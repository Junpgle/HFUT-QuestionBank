import {canonicalHanziId,migrateHanziHistoryEntry} from './hanziRevision.js';
import {getQuestionStateKey} from './questionStateKey.js';
export const FIELDS=['brushedIds','memorizedIds','masteredIds','wrongIds','favoriteIds'];
export const isOfficial=id=>typeof id==='string'&&id.length>0&&id.length<=160&&!id.startsWith('custom_');
export const historyKey=h=>JSON.stringify([String(h?.id??''),String(canonicalHanziId(h?.questionId)??''),String(h?.timestamp??'')]);
const validHistory=h=>h&&isOfficial(h.questionId)&&typeof h.timestamp==='string'&&Number.isFinite(Date.parse(h.timestamp));
const isPrivateQuestionId=id=>typeof id==='string'&&/^PRV-[a-z0-9-]+-Q[1-9][0-9]*$/.test(id);
const sanitizeHistoryEntry=raw=>{
  const h=migrateHanziHistoryEntry(raw);
  if(!isPrivateQuestionId(h?.questionId))return h;
  const safe={};
  for(const key of ['id','questionId','timestamp','action','isCorrect','source','objectiveCorrect'])if(h[key]!==undefined)safe[key]=h[key];
  if(typeof h.countMastered==='boolean')safe.countMastered=h.countMastered;
  const answerRevisionVersion=Number(h.answerRevisionVersion);
  if(Number.isSafeInteger(answerRevisionVersion)&&answerRevisionVersion>0)safe.answerRevisionVersion=answerRevisionVersion;
  return safe;
};
const compareHistory=(a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)||historyKey(a).localeCompare(historyKey(b));
export function normalizeProgress(input={},limit=Infinity){
  input=input||{};
  const out={};
  // 答题状态集合映射到等价组 groupKey（只维护一份共享状态）；历史记录保留原始题号。
  for(const k of FIELDS)out[k]=[...new Set(Array.from(Array.isArray(input[k])||input[k] instanceof Set?input[k]:[]).filter(isOfficial).map(getQuestionStateKey))].sort();
  const map=new Map();
  for(const raw of Array.isArray(input.history)?input.history:[]){
    const h=sanitizeHistoryEntry(raw);
    if(!validHistory(h))continue;
    const key=historyKey(h),previous=map.get(key);
    if(!previous){map.set(key,h);continue;}
    const previousRevision=Number(previous.answerRevisionVersion)||0;
    const nextRevision=Number(h.answerRevisionVersion)||0;
    let selected=!previous.hanziLegacyQuestionId&&h.hanziLegacyQuestionId?h:previous;
    const revision=Math.max(previousRevision,nextRevision);
    if(revision>0&&Number(selected.answerRevisionVersion)!==revision)selected={...selected,answerRevisionVersion:revision};
    const countMastered=previous.countMastered===false||h.countMastered===false
      ?false
      :previous.countMastered===true||h.countMastered===true
        ?true
        :undefined;
    if(typeof countMastered==='boolean'&&selected.countMastered!==countMastered)selected={...selected,countMastered};
    map.set(key,selected);
  }
  out.history=[...map.values()].sort(compareHistory).slice(0,limit);
  return out;
}
export function diffProgress(before,after,makeId=()=>crypto.randomUUID()){
  const a=normalizeProgress(before),b=normalizeProgress(after),ops=[];
  for(const field of [...FIELDS,'history']){
    const map=x=>new Map(x[field].map(v=>[field==='history'?historyKey(v):v,v]));
    const old=map(a),next=map(b);
    for(const [key,value] of next)if(!old.has(key))ops.push({id:makeId(),field,key,value});
    for(const key of old.keys())if(!next.has(key))ops.push({id:makeId(),field,key,value:null});
  }
  return ops;
}
function canonicalOp(o){
 if(FIELDS.includes(o.field)){const key=getQuestionStateKey(o.key);return {...o,key,value:o.value===null?null:key};}
 if(o.field==='history'){if(o.value!==null){const value=sanitizeHistoryEntry(o.value);return {...o,value,key:historyKey(value)};}try{const [id,questionId,timestamp]=JSON.parse(o.key);return {...o,key:historyKey({id,questionId,timestamp})};}catch{return o;}}
 return o;
}
export function applyOps(input,ops,limit=Infinity){
  const out=normalizeProgress(input);
  const maps=Object.fromEntries([...FIELDS,'history'].map(k=>[k,new Map(out[k].map(v=>[k==='history'?historyKey(v):v,v]))]));
  for(const raw of ops){const o=canonicalOp(raw);const m=maps[o.field];if(!m)continue;if(o.value===null)m.delete(o.key);else m.set(o.key,o.value);}
  for(const k of [...FIELDS,'history'])out[k]=[...maps[k].values()];
  return normalizeProgress(out,limit);
}
export function coalesceOps(...lists){
  const m=new Map();
  for(const list of lists)for(const raw of list||[]){const o=canonicalOp(raw);m.set(JSON.stringify([o.field,o.key]),o);}
  return [...m.values()];
}
export function acknowledgeOps(pending,ids){const ack=new Set(ids);return pending.filter(o=>!ack.has(o.id));}
export function mergeLegacy(a,b,limit=500){
  const x=normalizeProgress(a),y=normalizeProgress(b);
  return normalizeProgress(Object.fromEntries([...FIELDS,'history'].map(k=>[k,[...x[k],...y[k]]])),limit);
}
// The cloud stores the latest 500 histories. Preserve local records older than its window.
export function reconcileProgress(cloud,local,pending){
  const remote=normalizeProgress(cloud,500),old=normalizeProgress(local);
  if(remote.history.length>=500){
    // 与云端排序保持一致。同一毫秒内的记录也可能分布在窗口两侧。
    const cutoff=remote.history.at(-1);
    remote.history.push(...old.history.filter(h=>compareHistory(h,cutoff)>0));
  }
  return applyOps(remote,pending);
}
export function makeJournal(view){
  const all=normalizeProgress(view);
  return {view:all,pending:diffProgress({},normalizeProgress(all,500)),lastPull:0};
}
export function observeJournal(journal,view){
  const next=normalizeProgress(view),delta=diffProgress(journal.view,next);
  if(!delta.length)return journal;
  return {...journal,view:next,pending:coalesceOps(journal.pending,delta)};
}

// Persist only newly observed operations, never replace another tab's dirty log.
// The server response is canonical; preserve all pending operations not acknowledged by ID.
export function mergeJournalWrite(stored,previous,next,mode='local',cloud=null,ack=[],normalizeView=view=>view){
  if(!stored?.view||!Array.isArray(stored.pending))return next;
  const oldIds=new Set((previous?.pending||[]).map(o=>o.id));
  const newOps=next.pending.filter(o=>!oldIds.has(o.id));
  if(mode==='remote'){
    const pending=coalesceOps(acknowledgeOps(stored.pending,ack),newOps);
    return {...stored,...next,pending,view:normalizeView(reconcileProgress(cloud,stored.view,pending))};
  }
  if(mode==='init'){
    // A concurrently opened tab may have already saved a journal during initialization.
    const pending=coalesceOps(stored.pending,next.pending);
    return {...stored,...next,pending,view:normalizeView(applyOps(stored.view,pending))};
  }
  const pending=coalesceOps(stored.pending,newOps);
  return {...stored,...next,pending,view:normalizeView(applyOps(stored.view,newOps))};
}

// An empty local journal is not proof that the account has no cloud progress.
export function needsInitialProgressRead(view,checked){
  if(checked)return false;
  const p=normalizeProgress(view);
  return [...FIELDS,'history'].every(k=>p[k].length===0);
}
export function hasCompleteProgress(progress){
  return [...FIELDS,'history'].every(k=>Array.isArray(progress?.[k]));
}

// 只允许本批次的确认清除待上传操作，避免误删请求途中产生的新操作。
export function validateProgressSync(response, sent){
  if(response?.progressProtocol!==2||!Array.isArray(response.ack))throw Error('普通题库同步协议未更新，请先部署新版后端');
  if(!hasCompleteProgress(response.progress))throw Error('云端进度响应不完整，保留本地数据');
  const ack=new Set(response.ack);
  if(response.ack.length!==sent.length||sent.some(op=>!ack.has(op.id)))throw Error('云端确认与本次上传不一致，保留待同步记录');
}

export function parseProgressRead(response){
  if(response?.found===false)return normalizeProgress({});
  if(response?.found!==true||!hasCompleteProgress(response.progress))throw Error('云端进度响应不完整，保留本地数据');
  return normalizeProgress(response.progress);
}

// 只连续处理首批开始时已有的积压，持续答题不会无限占用跨标签页同步锁。
export async function syncProgressBatches(options,send){
  let result=await send(options);
  let remaining=result?.backlog||0;
  while(result?.success&&remaining>0&&!options.keepalive){
    result=await send({includeProgress:true,heartbeat:false,batchLimit:Math.min(1500,remaining)});
    const sent=result?.uploaded;
    if(!sent)break;
    remaining=Math.min(remaining-sent,result?.backlog||0);
  }
  return result;
}

// 过期的本地时间戳不能让刚结束的同步立即重新入队。
export function nextSyncAt(journal,now,retryAt,lastAttempt){
  return Math.max(retryAt,lastAttempt+30000,Math.min(
    (journal.dirtySince||now)+300000,(journal.lastChange||now)+30000
  ));
}

// 写入磁盘的是当前标签页已有的操作时，保留界面上的删除等编辑。
// 重放同一批操作并按历史重新推导状态，可能把刚删除的错题再次加回。
export function needsJournalRefresh(disk,local){
  return disk.lastPull!==local.lastPull||disk.pending.length!==local.pending.length||
    disk.pending.some((op,i)=>op.id!==local.pending[i].id);
}
