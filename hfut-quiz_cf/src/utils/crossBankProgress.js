import {parseFillAnswer} from './fillAnswer.js';
import {needsInitialProgressRead} from './progressSync.js';

// 与进度日志的首次拉取条件一致。已有本地记录时无需等待空日志恢复。
export function canSyncMatchedProgress(journal,uid,cloudSync,initialUid,online=globalThis.navigator?.onLine!==false){
  if(!uid||String(journal?.userId)!==String(uid))return false;
  return !cloudSync||!online||!needsInitialProgressRead(journal.view,initialUid===String(uid));
}

const asSet=value=>value instanceof Set?new Set(value):new Set(Array.isArray(value)?value:[]);
const sameSet=(a,b)=>a.size===b.size&&[...a].every(value=>b.has(value));
const count=value=>Math.max(0,Math.floor(Number(value)||0));

function latestAnswer(history,ids){
  let latest=null;
  for(const item of Array.isArray(history)?history:[]){
    if(item?.action!=='answer'||typeof item.isCorrect!=='boolean'||!ids.has(item.questionId))continue;
    const parsed=Date.parse(item.timestamp);
    const at=Number.isFinite(parsed)?parsed:0;
    if(!latest||at>latest.at||(at===latest.at&&item.isCorrect===false&&latest.isCorrect===true)){
      latest={at,isCorrect:item.isCorrect};
    }
  }
  return latest;
}

/**
 * Mirror only explicitly matched question pairs. Positive/negative answer
 * conflicts are resolved by the latest answer evidence; without evidence,
 * a wrong state wins over mastery to avoid falsely marking a question learned.
 */
export function mergeMatchedQuestionProgress(progress={},pairs=[]){
  const brushedIds=asSet(progress.brushedIds);
  const memorizedIds=asSet(progress.memorizedIds);
  const masteredIds=asSet(progress.masteredIds);
  const wrongIds=asSet(progress.wrongIds);
  const favoriteIds=asSet(progress.favoriteIds);
  const correctStreaks={...(progress.correctStreaks||{})};

  for(const pair of Array.isArray(pairs)?pairs:[]){
    const publicId=String(pair?.publicId||''),privateId=String(pair?.privateId||'');
    if(!publicId||!privateId||publicId===privateId)continue;
    const ids=new Set([publicId,privateId]);
    const mirrorSet=set=>{
      if(set.has(publicId)||set.has(privateId)){set.add(publicId);set.add(privateId);}
    };
    mirrorSet(brushedIds);
    mirrorSet(memorizedIds);
    mirrorSet(favoriteIds);

    const latest=latestAnswer(progress.history,ids);
    const hasWrong=wrongIds.has(publicId)||wrongIds.has(privateId);
    const hasMastered=masteredIds.has(publicId)||masteredIds.has(privateId);
    const streak=Math.max(count(correctStreaks[publicId]),count(correctStreaks[privateId]));
    const publicMasteryEligible=pair.publicMasteryEligible!==false&&pair.masteryEligible!==false;
    const privateMasteryEligible=pair.privateMasteryEligible!==false&&pair.masteryEligible!==false;

    if((latest?.isCorrect===false&&hasWrong)||(!latest&&hasWrong)){
      wrongIds.add(publicId);wrongIds.add(privateId);
      masteredIds.delete(publicId);masteredIds.delete(privateId);
      delete correctStreaks[publicId];delete correctStreaks[privateId];
    }else{
      if(latest?.isCorrect===true){
        wrongIds.delete(publicId);wrongIds.delete(privateId);
      }
      if(hasMastered&&publicMasteryEligible)masteredIds.add(publicId);
      else masteredIds.delete(publicId);
      if(hasMastered&&privateMasteryEligible)masteredIds.add(privateId);
      else masteredIds.delete(privateId);
      if(streak>0&&publicMasteryEligible)correctStreaks[publicId]=streak;
      else delete correctStreaks[publicId];
      if(streak>0&&privateMasteryEligible)correctStreaks[privateId]=streak;
      else delete correctStreaks[privateId];
    }
  }

  return {brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,correctStreaks};
}

/**
 * Build a one-to-one map for the shared Xigai public/private question banks.
 * Only unchanged-answer matches are eligible; private question text stays in
 * the Worker and this helper receives lightweight ID/metadata summaries only.
 */
export function buildMatchedQuestionProgressPairs({
  sourceQuestions=[],
  matches=[],
  privateQuestions=[],
  bankId,
  publicIdPrefix='HGD-XIGAI-Q',
  publicNonMasteryIds=[],
  privateNonMasteryIds=[]
}={}){
  const id=String(bankId||'');
  if(!id||!Array.isArray(sourceQuestions)||!Array.isArray(matches))return [];
  const references=privateQuestions instanceof Map
    ?privateQuestions
    :new Map((Array.isArray(privateQuestions)?privateQuestions:[]).filter(question=>question?.id).map(question=>[question.id,question]));
  const publicExcluded=publicNonMasteryIds instanceof Set?publicNonMasteryIds:new Set(publicNonMasteryIds||[]);
  const privateExcluded=privateNonMasteryIds instanceof Set?privateNonMasteryIds:new Set(privateNonMasteryIds||[]);
  const privatePrefix='PRV-'+id+'-Q';
  const candidates=[];
  for(let index=0;index<sourceQuestions.length;index++){
    const source=sourceQuestions[index],match=matches[index];
    const publicId=String(source?.id||''),privateId=String(match?.previousId||'');
    const publicNumber=publicId.startsWith(publicIdPrefix)?publicId.slice(publicIdPrefix.length):'';
    const privateNumber=privateId.startsWith(privatePrefix)?privateId.slice(privatePrefix.length):'';
    if(!/^[1-9][0-9]*$/.test(publicNumber)||!/^[1-9][0-9]*$/.test(privateNumber)||match?.status!=='matched'||match.answerChanged!==false)continue;
    const privateQuestion=references.get(privateId);
    if(!privateQuestion)continue;
    candidates.push({
      publicId,
      privateId,
      publicMasteryEligible:source.masteryEligible!==false&&!publicExcluded.has(publicId),
      privateMasteryEligible:privateQuestion.masteryEligible!==false&&!privateExcluded.has(privateId)
    });
  }
  const publicCounts=new Map(),privateCounts=new Map();
  for(const pair of candidates){
    publicCounts.set(pair.publicId,(publicCounts.get(pair.publicId)||0)+1);
    privateCounts.set(pair.privateId,(privateCounts.get(pair.privateId)||0)+1);
  }
  return candidates.filter(pair=>publicCounts.get(pair.publicId)===1&&privateCounts.get(pair.privateId)===1);
}

function subjectMask(subject){
  const text=String(subject||'');
  const seeds=[0x811c9dc5,0x9e3779b9,0x85ebca6b,0xc2b2ae35];
  return seeds.map(seed=>{
    let hash=seed;
    for(let index=0;index<text.length;index++){
      hash^=text.charCodeAt(index);
      hash=Math.imul(hash,0x01000193)>>>0;
    }
    return hash.toString(16).padStart(8,'0');
  }).join('');
}

/**
 * Create a deterministic UUIDv8 for a mirrored FSRS event. Native app events
 * use crypto.randomUUID() (UUIDv4); UUIDv8 marks a mirror so it is never
 * mirrored back and forth between the two subject stores.
 */
export function mirroredLearningEventId(originSubject,eventId){
  const source=String(eventId||'').toLowerCase().replace(/-/g,'');
  if(!/^[0-9a-f]{32}$/.test(source)||source[12]!=='4')return null;
  const mask=subjectMask(originSubject).split('');
  mask[16]=(Number.parseInt(mask[16],16)&0x3).toString(16);
  const result=source.split('').map((char,index)=>(Number.parseInt(char,16)^Number.parseInt(mask[index],16)).toString(16));
  result[12]='8';
  result[16]=(Number.parseInt(result[16],16)&0x3|0x8).toString(16);
  const hex=result.join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

export function isMirroredLearningEventId(eventId){
  return typeof eventId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId);
}

/** Convert only question-specific FSRS intro/rate events; plans stay subject-specific. */
export function mirrorMatchedLearningEvents(events,questionIdMap,originSubject){
  const mapping=questionIdMap instanceof Map?questionIdMap:new Map(Object.entries(questionIdMap||{}));
  const mirrored=[];
  for(const event of Array.isArray(events)?events:[]){
    if(!event||isMirroredLearningEventId(event.id)||!['intro','rate'].includes(event.kind))continue;
    const questionId=mapping.get(event.questionId);
    const id=mirroredLearningEventId(originSubject,event.id);
    if(!questionId||!id)continue;
    const copy={...event,id,questionId};
    delete copy.synced;
    if(typeof event.relearnOf==='string'){
      const relearnOf=mirroredLearningEventId(originSubject,event.relearnOf);
      if(relearnOf)copy.relearnOf=relearnOf;
      else delete copy.relearnOf;
    }
    mirrored.push(copy);
  }
  return mirrored;
}

export function sameProgressSet(a,b){return sameSet(asSet(a),asSet(b));}
export function sameProgressRecord(a={},b={}){
  const keys=new Set([...Object.keys(a||{}),...Object.keys(b||{})]);
  for(const key of keys)if(count(a?.[key])!==count(b?.[key]))return false;
  return true;
}

// 仅用于习概跨库比对，不改变私有题库更新时的 ID 继承规则。
export function matchSharedQuestions(privateQuestions,publicQuestions){
  const clean=value=>String(value??'').normalize('NFKC').replace(/[\s“”"]/gu,'').replace(/[。.]$/u,'');
  function key(q){
    const stem=clean(q.question),options=(q.options||[]).map(clean);
    if(!stem||!options.length||options.some(x=>!x)||!Array.isArray(q.rawAnswer)||!q.rawAnswer.length)return null;
    if(q.type==='fill'){
      if(options.length!==1||q.rawAnswer.length!==1||q.rawAnswer[0]!==0)return null;
      const blanks=parseFillAnswer(q.options[0],q.question).map(group=>group.map(clean).sort());
      return blanks.some(group=>group.some(x=>!x))?null:JSON.stringify([q.type,stem,blanks]);
    }
    const answers=q.rawAnswer.map(i=>options[i]);
    if(answers.some(x=>!x))return null;
    return JSON.stringify([q.type,stem,options.sort(),answers.sort()]);
  }
  const buildOptionLetterMap=(publicQ,privateQ)=>{
    if(!publicQ||!privateQ||publicQ.type==='fill'||privateQ.type==='fill')return null;
    const pubOpts=Array.isArray(publicQ.options)?publicQ.options:[];
    const prvOpts=Array.isArray(privateQ.options)?privateQ.options:[];
    if(!pubOpts.length||pubOpts.length!==prvOpts.length||pubOpts.length>26)return null;
    const prvIndexByText=new Map();
    for(let i=0;i<prvOpts.length;i++){
      const text=clean(prvOpts[i]);
      if(!text)return null;
      prvIndexByText.set(text,prvIndexByText.has(text)?-1:i);
    }
    const map={};
    for(let i=0;i<pubOpts.length;i++){
      const text=clean(pubOpts[i]);
      const targetIndex=prvIndexByText.get(text);
      if(!text||targetIndex===undefined||targetIndex<0)return null;
      map[String.fromCharCode(65+i)]=String.fromCharCode(65+targetIndex);
    }
    return map;
  };
  const unique=questions=>{
    const map=new Map();
    for(const q of questions){
      const k=key(q);
      if(k)map.set(k,map.has(k)?null:q);
    }
    return map;
  };
  const paid=unique(privateQuestions),free=unique(publicQuestions);
  return publicQuestions.map(q=>{
    const k=key(q),freeMatch=free.get(k),previous=freeMatch&&paid.get(k);
    if(!previous)return {previousId:null,status:'unmatched'};
    const optionLetterMap=buildOptionLetterMap(q,previous);
    return {previousId:previous.id,status:'matched',answerChanged:false,...(optionLetterMap?{optionLetterMap}:{})};
  });
}

// 仅投影浏览统计。原日志、匿名上报和全站统计仍只记录一次作答。
export function subjectAttemptHistory(history,ids,pairs=[]){
  const peers=new Map();
  for(const {publicId,privateId} of pairs){
    if(ids.has(publicId))peers.set(privateId,publicId);
    if(ids.has(privateId))peers.set(publicId,privateId);
  }
  const result=[];
  for(const h of history){
    if(!h?.questionId)continue;
    if(ids.has(h.questionId))result.push(h);
    else if(peers.has(h.questionId)&&['answer','memorize'].includes(h.action)){
      const {id,action,isCorrect,timestamp}=h;
      result.push({id,action,isCorrect,timestamp,questionId:peers.get(h.questionId)});
    }
  }
  return result;
}
