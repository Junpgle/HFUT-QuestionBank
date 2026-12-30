import {canonicalHanziId,migrateHanziHistoryEntry} from '../../hfut-quiz_cf/src/utils/hanziRevision.js';
import {getQuestionStateKey} from '../../hfut-quiz_cf/src/utils/questionStateKey.js';
export const FIELDS=['brushedIds','memorizedIds','masteredIds','wrongIds','favoriteIds'];
export const isOfficial=id=>typeof id==='string'&&id.length>0&&id.length<=160&&!id.startsWith('custom_');
export const historyKey=h=>JSON.stringify([String(h?.id??''),String(canonicalHanziId(h?.questionId)??''),String(h?.timestamp??'')]);
const validHistory=h=>h&&isOfficial(h.questionId)&&typeof h.timestamp==='string'&&Number.isFinite(Date.parse(h.timestamp));
const isPrivateQuestionId=id=>typeof id==='string'&&id.startsWith('PRV-');
const privateBankIdFromQuestionId=id=>typeof id==='string'?id.match(/^PRV-([a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)-Q[1-9][0-9]*$/)?.[1]||null:null;
const MAX_NON_PRIVATE_HISTORY_BYTES=8000;
const MAX_PROGRESS_ROW_BYTES=1_500_000;
const progressEncoder=new TextEncoder();
const sanitizeHistoryEntry=raw=>{
  const h=migrateHanziHistoryEntry(raw);
  if(!isPrivateQuestionId(h?.questionId)){
    if(!h||typeof h!=='object')return null;
    try{if(progressEncoder.encode(JSON.stringify(h)).length>MAX_NON_PRIVATE_HISTORY_BYTES)return null;}
    catch{return null;}
    return h;
  }
  const safe={};
  for(const key of ['id','questionId','timestamp','action','isCorrect','source','objectiveCorrect'])if(h[key]!==undefined)safe[key]=h[key];
  if(typeof h.countMastered==='boolean')safe.countMastered=h.countMastered;
  const answerRevisionVersion=Number(h.answerRevisionVersion);
  if(Number.isSafeInteger(answerRevisionVersion)&&answerRevisionVersion>0)safe.answerRevisionVersion=answerRevisionVersion;
  return safe;
};
export function normalizeProgress(input={},limit=Infinity){
  input=input||{};
  const out={};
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
  out.history=[...map.values()].sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)||historyKey(a).localeCompare(historyKey(b))).slice(0,limit);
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
    const cutoff=Date.parse(remote.history.at(-1).timestamp);
    remote.history.push(...old.history.filter(h=>Date.parse(h.timestamp)<cutoff));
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

const COLS=['brushed_ids','memorized_ids','mastered_ids','wrong_ids','favorite_ids','history'];
const parse=x=>{try{return JSON.parse(x||'[]');}catch{return [];}};
const rowProgress=row=>normalizeProgress(Object.fromEntries([...FIELDS,'history'].map((k,i)=>[k,parse(row?.[COLS[i]])])),500);
const containsPrivateProgress=value=>{
  const p=normalizeProgress(value||{});
  return FIELDS.some(field=>p[field].some(id=>isPrivateQuestionId(id)))||p.history.some(item=>isPrivateQuestionId(item.questionId));
};
const filterPrivateProgress=(value,allowed)=>{
  const p=normalizeProgress(value||{});
  for(const field of FIELDS)p[field]=p[field].filter(id=>{
    if(!isPrivateQuestionId(id))return true;
    const bankId=privateBankIdFromQuestionId(id);
    return !!bankId&&allowed.has(bankId);
  });
  p.history=p.history.filter(item=>{
    if(!isPrivateQuestionId(item.questionId))return true;
    const bankId=privateBankIdFromQuestionId(item.questionId);
    return !!bankId&&allowed.has(bankId);
  });
  return normalizeProgress(p);
};
const filterPrivateOps=(ops,allowed)=>(ops||[]).filter(o=>{
  let questionId=o.field==='history'?(o.value===null?(()=>{try{return JSON.parse(o.key)?.[1]||'';}catch{return '';}})():o.value?.questionId):o.key;
  if(!isPrivateQuestionId(questionId))return true;
  const bankId=privateBankIdFromQuestionId(questionId);
  return !!bankId&&allowed.has(bankId);
});
export function validateOps(ops){
  if(!Array.isArray(ops)||ops.length>15000)throw Error('无效进度增量');
  const ids=new Set();
  return ops.map(o=>{
    if(!o||typeof o.id!=='string'||!/^[a-f0-9-]{36}$/i.test(o.id)||ids.has(o.id)||typeof o.key!=='string'||o.key.length>500||![...FIELDS,'history'].includes(o.field))throw Error('无效进度事件');
    ids.add(o.id);
    if(o.field==='history'){
      if(o.value!==null&&(!validHistory(o.value)||(historyKey(o.value)!==o.key&&JSON.stringify([String(o.value.id??''),String(o.value.questionId??''),String(o.value.timestamp??'')])!==o.key)||JSON.stringify(o.value).length>16000))throw Error('无效历史记录');
    }else if(!isOfficial(o.key)||(o.value!==null&&o.value!==o.key))throw Error('无效题目状态');
    return {id:o.id,field:o.field,key:o.key,value:o.value};
  });
}
const collectPrivateBankIds=(rawBefore,ops,legacy)=>{
  const bankIds=new Set();
  const addId=id=>{const bankId=privateBankIdFromQuestionId(id);if(bankId)bankIds.add(bankId);};
  for(const snapshot of [rawBefore,legacy]){
    if(!snapshot)continue;
    const p=normalizeProgress(snapshot);
    for(const field of FIELDS)for(const id of p[field])addId(id);
    for(const item of p.history)addId(item.questionId);
  }
  for(const o of ops||[]){
    const id=o?.field==='history'?(o.value===null?(()=>{try{return JSON.parse(o.key)?.[1]||'';}catch{return '';}})():o.value?.questionId):o?.key;
    addId(id);
  }
  return bankIds;
};
// 按 UTF-8 字节限制裁剪最旧的历史记录。先一次算出每条历史的体积再逐条扣除，
// 避免旧实现每次 pop 后都重新 JSON.stringify + 编码整个进度，在接近上限时产生二次方 CPU 与内存开销。
function trimHistoryToFit(progress,maxBytes){
  const history=progress.history||[];
  if(!history.length)return progress;
  // JSON 数组只含 ASCII 分隔符，按「空数组基线 + 各条目字节 + 逗号」可精确还原整体字节数。
  const baseBytes=progressEncoder.encode(JSON.stringify({...progress,history:[]})).length;
  const entryBytes=history.map(item=>progressEncoder.encode(JSON.stringify(item)).length);
  let total=baseBytes+entryBytes.reduce((sum,size)=>sum+size,0)+(history.length-1);
  if(total<=maxBytes)return progress;
  let keep=history.length;
  while(keep>0&&total>maxBytes){
    keep-=1;
    total-=entryBytes[keep]+(keep>0?1:0);
  }
  return keep===history.length?progress:{...progress,history:history.slice(0,keep)};
}
// Compare-and-swap protects the existing UserProgress table from concurrent stale overwrites.
// updated_at advances monotonically per user, including simultaneous writes in the same millisecond.
export async function mergeUserProgress(db,uid,{ops=null,legacy=null}={}){
  for(let attempt=0;attempt<8;attempt++){
    const row=await db.prepare('SELECT * FROM UserProgress WHERE user_id=?').bind(uid).first();
    const rawBefore=rowProgress(row);
    let before=rawBefore,acceptedOps=ops,acceptedLegacy=legacy;
    if(containsPrivateProgress(rawBefore)||ops?.some(o=>isPrivateQuestionId(o.field==='history'?(o.value===null?(()=>{try{return JSON.parse(o.key)?.[1]||'';}catch{return '';}})():o.value?.questionId):o.key))||containsPrivateProgress(legacy)){
      const idList=[...collectPrivateBankIds(rawBefore,ops,legacy)];
      const existingBanks=new Set();
      const allowed=new Set();
      for(let i=0;i<idList.length;i+=45){
        const chunk=idList.slice(i,i+45);
        const placeholders=chunk.map(()=>'?').join(',');
        const bankRows=await db.prepare(
          `SELECT b.bank_id,CASE WHEN b.owner_id=? OR EXISTS(SELECT 1 FROM PrivateBankGrants g WHERE g.bank_id=b.bank_id AND g.user_id=? AND g.revoked_at IS NULL) THEN 1 ELSE 0 END AS can_sync FROM PrivateBanks b WHERE b.is_active=1 AND b.bank_id IN (${placeholders})`
        ).bind(uid,uid,...chunk).all();
        for(const item of bankRows.results||[]){
          const bankId=String(item.bank_id);
          existingBanks.add(bankId);
          if(Number(item.can_sync)===1)allowed.add(bankId);
        }
      }
      // Keep previously synced personal progress while a grant is revoked; discard it only when the bank itself is deleted.
      before=filterPrivateProgress(rawBefore,existingBanks);
      if(ops)acceptedOps=filterPrivateOps(ops,allowed);
      if(legacy)acceptedLegacy=filterPrivateProgress(legacy,allowed);
    }
    const storedProgress=row?Object.fromEntries([...FIELDS,'history'].map((field,i)=>[field,parse(row[COLS[i]])])):null;
    const needsSanitize=!!row&&JSON.stringify(storedProgress)!==JSON.stringify(before);
    if(!acceptedOps?.length&&!acceptedLegacy&&!needsSanitize)return before;
    const after=trimHistoryToFit(acceptedOps?applyOps(before,acceptedOps,500):acceptedLegacy?mergeLegacy(before,acceptedLegacy,500):before,MAX_PROGRESS_ROW_BYTES);
    if(progressEncoder.encode(JSON.stringify(after)).length>MAX_PROGRESS_ROW_BYTES)throw Error('进度数据超出安全大小上限');
    if(row&&!needsSanitize&&JSON.stringify(before)===JSON.stringify(after))return after;
    const ts=new Date(Math.max(Date.now(),(Date.parse(row?.updated_at)||0)+1)).toISOString();
    const values=[...FIELDS,'history'].map(k=>JSON.stringify(after[k]));
    const result=row?await db.prepare('UPDATE UserProgress SET brushed_ids=?,memorized_ids=?,mastered_ids=?,wrong_ids=?,favorite_ids=?,history=?,updated_at=? WHERE user_id=? AND updated_at IS ?').bind(...values,ts,uid,row.updated_at).run():
      await db.prepare('INSERT INTO UserProgress(user_id,brushed_ids,memorized_ids,mastered_ids,wrong_ids,favorite_ids,history,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO NOTHING').bind(uid,...values,ts).run();
    if(result.meta?.changes===1)return after;
  }
  throw Error('进度正在并发更新，请稍后重试');
}
