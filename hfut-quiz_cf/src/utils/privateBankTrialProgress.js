// A trial snapshot survives bank updates. Never carry progress to a different
// question merely because the owner reused its positional ID.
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
  const ids=new Set(matchedIds);
  return {brushed:[...new Set((progress?.brushed||[]).filter(id=>ids.has(id)))],wrong:[...new Set((progress?.wrong||[]).filter(id=>ids.has(id)))]};
}
