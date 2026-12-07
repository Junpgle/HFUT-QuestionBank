// A trial snapshot survives bank updates. Never carry progress to a different
// question merely because the owner reused its positional ID.
const progressKey=(bankId,uid)=>'qbank-private-trial-progress:'+bankId+':'+String(uid??'guest');
const validId=(bankId,id)=>{
  const prefix='PRV-'+bankId+'-Q';
  return typeof id==='string'&&id.startsWith(prefix)&&/^[1-9][0-9]*$/.test(id.slice(prefix.length));
};
export function emptyPrivateBankTrialProgress(){
  return {version:2,answers:{},wrong:[],favorites:[],mastered:[],memorized:[],correctStreaks:{},history:[],fingerprints:{}};
}
function normalizePrivateBankTrialProgress(raw,bankId){
  const empty=emptyPrivateBankTrialProgress();
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return empty;
  // Migrate the original trial format, which stored questionId -> right/wrong.
  const answersSource=raw.version===2&&raw.answers&&typeof raw.answers==='object'?raw.answers:raw;
  const answers=Object.fromEntries(Object.entries(answersSource).filter(([id,value])=>validId(bankId,id)&&(value==='right'||value==='wrong')));
  const ids=value=>[...new Set((Array.isArray(value)?value:[]).filter(id=>validId(bankId,id)))];
  const correctStreaks=Object.fromEntries(Object.entries(raw.correctStreaks||{}).filter(([id,value])=>validId(bankId,id)&&Number.isSafeInteger(Number(value))&&Number(value)>0).map(([id,value])=>[id,Math.min(99,Number(value))]));
  const history=(Array.isArray(raw.history)?raw.history:[]).filter(item=>item&&validId(bankId,item.questionId)&&typeof item.timestamp==='string'&&Number.isFinite(Date.parse(item.timestamp))).slice(0,500).map(item=>({
    id:String(item.id||'').slice(0,80),
    questionId:item.questionId,
    action:['answer','memorize'].includes(item.action)?item.action:'answer',
    ...(typeof item.isCorrect==='boolean'?{isCorrect:item.isCorrect}:{}),
    ...(typeof item.source==='string'?{source:item.source.slice(0,32)}:{}),
    ...(item.source==='exam-cram'&&typeof item.exam==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(item.exam)?{exam:item.exam}:{}),
    ...(typeof item.objectiveCorrect==='boolean'?{objectiveCorrect:item.objectiveCorrect}:{}),
    timestamp:item.timestamp
  }));
  return {
    version:2,
    answers,
    wrong:Array.isArray(raw.wrong)?ids(raw.wrong):Object.entries(answers).filter(([,value])=>value==='wrong').map(([id])=>id),
    favorites:ids(raw.favorites),
    mastered:ids(raw.mastered),
    memorized:ids(raw.memorized),
    correctStreaks,
    history,
    fingerprints:Object.fromEntries(Object.entries(raw.fingerprints||{}).filter(([id,hash])=>validId(bankId,id)&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash)).slice(0,30))
  };
}
export function readPrivateBankTrialProgress(bankId,uid){
  try{return normalizePrivateBankTrialProgress(JSON.parse(localStorage.getItem(progressKey(bankId,uid))||'null'),bankId);}
  catch{return emptyPrivateBankTrialProgress();}
}
export function writePrivateBankTrialProgress(bankId,uid,progress){
  const safe=normalizePrivateBankTrialProgress(progress,bankId);
  try{
    const key=progressKey(bankId,uid),old=readPrivateBankTrialProgress(bankId,uid);
    if(!Object.keys(old.fingerprints).length&&(Object.keys(old.answers).length||old.history.length||old.favorites.length||old.mastered.length||old.memorized.length)&&!localStorage.getItem(key+':legacy'))localStorage.setItem(key+':legacy',JSON.stringify(old));
    localStorage.setItem(key,JSON.stringify(safe));
  }catch{/* storage may be unavailable */}
  return safe;
}
export async function trialQuestionFingerprint(q){
  const bytes=new TextEncoder().encode(JSON.stringify([q.type,q.question,q.options??[],q.rawAnswer??null]));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function trialFingerprints(rows){
  return Object.fromEntries(await Promise.all(rows.slice(0,30).map(async q=>[q.id,await trialQuestionFingerprint(q)])));
}
export async function matchTrialFingerprints(byId,fingerprints){
  const entries=Object.entries(fingerprints||{}).slice(0,30);
  const results=await Promise.all(entries.map(async ([id,hash])=>{
    const q=byId.get(id);
    return q&&typeof hash==='string'&&hash===await trialQuestionFingerprint(q)?id:null;
  }));
  return results.filter(Boolean);
}
export function filterTrialProgress(progress,matchedIds){
  const ids=new Set(matchedIds),filter=value=>[...new Set((Array.isArray(value)?value:[]).filter(id=>ids.has(id)))];
  return {
    brushed:filter(progress?.brushed),
    wrong:filter(progress?.wrong),
    favorites:filter(progress?.favorites),
    mastered:filter(progress?.mastered),
    memorized:filter(progress?.memorized),
    correctStreaks:Object.fromEntries(Object.entries(progress?.correctStreaks||{}).filter(([id,value])=>ids.has(id)&&Number.isSafeInteger(Number(value))&&Number(value)>0)),
    history:(Array.isArray(progress?.history)?progress.history:[]).filter(item=>item&&ids.has(item.questionId)).slice(0,500)
  };
}

/** Only retain records from the snapshot in which the question was actually studied. */
export function bindTrialProgress(progress,fingerprints){
  const hashes=progress?.fingerprints||{};
  const ids=new Set(Object.keys(fingerprints||{}).filter(id=>hashes[id]===fingerprints[id]));
  const keep=values=>(values||[]).filter(id=>ids.has(id));
  return {
    ...emptyPrivateBankTrialProgress(),fingerprints:{...fingerprints},
    answers:Object.fromEntries(Object.entries(progress?.answers||{}).filter(([id])=>ids.has(id))),
    wrong:keep(progress?.wrong),favorites:keep(progress?.favorites),mastered:keep(progress?.mastered),memorized:keep(progress?.memorized),
    correctStreaks:Object.fromEntries(Object.entries(progress?.correctStreaks||{}).filter(([id])=>ids.has(id))),
    history:(progress?.history||[]).filter(item=>ids.has(item.questionId))
  };
}
export function mergeBoundTrialProgress(guest,own,fingerprints){
  const a=bindTrialProgress(guest,fingerprints),b=bindTrialProgress(own,fingerprints);
  const ownAnswered=new Set(Object.keys(b.answers));
  const union=(x,y)=>[...new Set([...x,...y])];
  const history=new Map([...a.history,...b.history].filter(item=>item.id).map(item=>[item.id,item]));
  return {...b,answers:{...a.answers,...b.answers},
    wrong:union(a.wrong.filter(id=>!ownAnswered.has(id)),b.wrong),
    favorites:union(a.favorites,b.favorites),
    mastered:union(a.mastered.filter(id=>!ownAnswered.has(id)),b.mastered),
    memorized:union(a.memorized,b.memorized),
    correctStreaks:{...Object.fromEntries(Object.entries(a.correctStreaks).filter(([id])=>!ownAnswered.has(id))),...b.correctStreaks},
    history:[...history.values()].sort((x,y)=>Date.parse(y.timestamp)-Date.parse(x.timestamp)).slice(0,500)};
}
// Snapshot-specific learning and practice keys prevent reused IDs from restoring old answers.
// The full list is sorted so server ordering alone cannot invalidate a session.
export async function trialSnapshotKey(fingerprints){
  const bytes=new TextEncoder().encode(JSON.stringify(Object.entries(fingerprints||{}).sort(([a],[b])=>a.localeCompare(b))));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
