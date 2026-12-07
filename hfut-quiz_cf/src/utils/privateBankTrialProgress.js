// A trial snapshot survives bank updates. Never carry progress to a different
// question merely because the owner reused its positional ID.
const progressKey=(bankId,uid)=>'qbank-private-trial-progress:'+bankId+':'+String(uid??'guest');
const validId=(bankId,id)=>{
  const prefix='PRV-'+bankId+'-Q';
  return typeof id==='string'&&id.startsWith(prefix)&&/^[1-9][0-9]*$/.test(id.slice(prefix.length));
};
export function emptyPrivateBankTrialProgress(){
  return {version:2,answers:{},wrong:[],favorites:[],mastered:[],memorized:[],correctStreaks:{},history:[]};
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
    history
  };
}
export function readPrivateBankTrialProgress(bankId,uid){
  try{return normalizePrivateBankTrialProgress(JSON.parse(localStorage.getItem(progressKey(bankId,uid))||'null'),bankId);}
  catch{return emptyPrivateBankTrialProgress();}
}
export function writePrivateBankTrialProgress(bankId,uid,progress){
  const safe=normalizePrivateBankTrialProgress(progress,bankId);
  try{localStorage.setItem(progressKey(bankId,uid),JSON.stringify(safe));}catch{/* storage may be unavailable */}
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
