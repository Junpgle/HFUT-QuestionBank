import {getQuestionStateKey} from '../utils/questionStateKey.js';
// Uncommitted interactions are local drafts, not memory observations.
const key=(user,subject)=>'qbank:learning-draft:v1:'+String(user?.id??'guest')+':'+subject;
export const cardVersion=c=>c?String(c.firstSeen)+':'+String(c.lastReview||0)+':'+String(c.reps||0)+(c.relearnedAt?':'+String(c.relearnedAt):''):'new';
export function readDraft(user,subject){
  if((String(subject||'').startsWith('private-')||String(subject||'').startsWith('custom_trial_'))){writeDraft(user,subject,null);return null;}
  try{return JSON.parse(localStorage.getItem(key(user,subject))||'null');}catch{return null;}
}
export function writeDraft(user,subject,value){
  try{
    if((String(subject||'').startsWith('private-')||String(subject||'').startsWith('custom_trial_'))){localStorage.removeItem(key(user,subject));return true;}
    if(value)localStorage.setItem(key(user,subject),JSON.stringify(value));else localStorage.removeItem(key(user,subject));
    return true;
  }catch{return false;}
}
export function validDraft(draft,ids,cards,plan){
  const a=draft?.answer;
  if(a!==undefined&&(!a||typeof a!=='object'||Array.isArray(a)||a.selected!==undefined&&(!Array.isArray(a.selected)||!a.selected.every(Number.isInteger))||a.inputs!==undefined&&(!Array.isArray(a.inputs)||!a.inputs.every(x=>x===null||typeof x==='string'))||a.text!==undefined&&typeof a.text!=='string'||a.relearning!==undefined&&typeof a.relearning!=='boolean'||a.result!==undefined&&![null,'correct','wrong','forgot','self','hint'].includes(a.result)))return false;
  return !!draft&&!!plan&&draft.exam===plan.exam&&draft.scope===plan.scope&&ids.includes(draft.task?.id)&&['intro','recall','review','relearn'].includes(draft.task.kind)&&draft.version===cardVersion(cards[draft.task.id])&&(!cards[draft.task.id]?.pendingRelearn||draft.task.kind==='relearn'||a?.result!=null);
}

// Presentation preference is independent of the memory schedule and draft answer indices.
const shuffleKey=user=>'qbank:learning-shuffle-options:v1:'+String(user?.id??'guest');
export function readShuffleOptions(user){
  try{return localStorage.getItem(shuffleKey(user))!=='off';}catch{return true;}
}
export function writeShuffleOptions(user,enabled){
  try{localStorage.setItem(shuffleKey(user),enabled?'on':'off');return true;}catch{return false;}
}

// Per-account, per-subject exclusions affect scheduling only, never memory events.
export const LEARNING_TYPES=['single','multiple','judgment','fill','big'];
const exclusionKey=(user,subject)=>'qbank:learning-exclusions:v1:'+String(user?.id??'guest')+':'+subject;
export function normalizeExclusions(value){
  return {types:[...new Set(Array.isArray(value?.types)?value.types.filter(t=>LEARNING_TYPES.includes(t)):[])],ids:[...new Set(Array.isArray(value?.ids)?value.ids.filter(id=>typeof id==='string'&&id.length>0):[])]};
}
export function readExclusions(user,subject){
  try{return normalizeExclusions(JSON.parse(localStorage.getItem(exclusionKey(user,subject))||'null'));}catch{return normalizeExclusions(null);}
}
export function writeExclusions(user,subject,value){
  try{localStorage.setItem(exclusionKey(user,subject),JSON.stringify(normalizeExclusions(value)));return true;}catch{return false;}
}
export function clearPrivateSubjectSession(user,subject){
  if(!user||typeof subject!=='string'||!subject.startsWith('private-'))return;
  for(const storageKey of [key(user,subject),exclusionKey(user,subject),'qbank:learning-pace:v1:'+String(user.id)+':'+subject]){
    try{localStorage.removeItem(storageKey);}catch{ /* ignore */ }
  }
}
export function eligibleLearningQuestions(questions,scope,exclusions){
  const {types,ids}=normalizeExclusions(exclusions),blockedTypes=new Set(types),blockedIds=new Set(ids);
  return questions.filter(q=>q?.id&&(!scope||scope==='all'||q.category===scope)&&!blockedTypes.has(q.type)&&!blockedIds.has(q.id));
}

export const LEARNING_FILTERS=Object.freeze(['all','wrong','favorite']);
export function normalizeLearningFilter(value){
  return LEARNING_FILTERS.includes(value)?value:'all';
}
function toQuestionIdSet(value){
  return value instanceof Set?value:new Set(Array.isArray(value)?value:[]);
}
export function filterLearningQuestions(questions,filter='all',wrongIds=[],favoriteIds=[]){
  const mode=normalizeLearningFilter(filter);
  if(mode==='all')return questions.filter(q=>q?.id);
  const selected=toQuestionIdSet(mode==='wrong'?wrongIds:favoriteIds);
  return questions.filter(q=>q?.id&&selected.has(getQuestionStateKey(q.id)));
}

// 保留本轮题号，再追加新分配的题和当前题。跳过的题不再占用题号。
export function sessionGridIds(allowed, previous, assigned, current) {
  const daily = new Set();
  for (const list of [previous, assigned]) {
    for (const id of list) if (allowed.has(id)) daily.add(id);
  }
  if (allowed.has(current)) daily.add(current);
  return daily;
}

export function gridOrder(allowed, daily, cards, showLearned) {
  const ordered = [...daily];
  let olderCount = 0;
  for (const id of allowed) {
    if (!cards[id] || daily.has(id)) continue;
    olderCount++;
    if (showLearned) ordered.push(id);
  }
  return {ordered, olderCount};
}
