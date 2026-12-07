import {useEffect,useState} from 'react';
import {ArrowRight,CheckCircle2,X} from 'lucide-react';
import {api} from '../api';
import {readSeenCorrections,unseenAdoptedIds,acknowledgeCorrections,correctionsLink} from '../utils/correctionAdoptionNotice.js';

// No background polling. Re-entering the home page can refresh after a short cooldown.
const TTL=5*60*1000;
let cache=null;
function getAdopted(uid){
 if(cache?.uid===uid&&Date.now()-cache.started<TTL)return cache.promise;
 const entry={uid,started:Date.now()};
 entry.promise=api.request('/question-corrections').then(result=>{
  if(String(api.getCurrentUser()?.id)!==uid||!Array.isArray(result?.items))throw Error('Correction history unavailable');
  return unseenAdoptedIds(result.items,new Set());
 }).catch(error=>{
  // Retain a cooldown even on failure; the notice is optional.
  throw error;
 });
 cache=entry;
 return entry.promise;
}
function storage(){try{return window.localStorage;}catch{return null;}}
export function CorrectionAdoptionNotice({user}){
 const uid=user?.id==null?'':String(user.id);
 const eligible=!!uid&&user?.privacy?.accepted===true&&!user?.privacy?.localOnly;
 const [result,setResult]=useState(null);
 useEffect(()=>{
  let active=true;
  if(!eligible){setResult(null);return;}
  getAdopted(uid).then(ids=>{
   if(active&&String(api.getCurrentUser()?.id)===uid)setResult({uid,ids:unseenAdoptedIds(ids.map(id=>({id,status:'merged'})),readSeenCorrections(uid,storage()))});
  }).catch(()=>{if(active)setResult(null);});
  return()=>{active=false;};
 },[uid,eligible]);
 const ids=eligible&&result?.uid===uid?result.ids:[];
 const dismiss=()=>{
  if(!ids.length)return;
  acknowledgeCorrections(uid,ids,storage());
  setResult({uid,ids:[]});
 };
 if(!ids.length)return null;
 return <section role="status" aria-labelledby="correction-adopted-title" className="w-full min-w-0 xl:flex-1 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-3 text-left dark:border-emerald-900/60 dark:bg-emerald-950/30">
  <div className="flex items-start gap-2.5">
   <CheckCircle2 size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"/>
   <div className="min-w-0 flex-1 space-y-1.5">
    <h2 id="correction-adopted-title" className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">你的勘误已经被采纳，感谢你的贡献！</h2>
    {ids.length>1&&<p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300">有 {ids.length} 条勘误已通过审核。</p>}
    <a href={correctionsLink} onClick={dismiss} className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950 dark:text-emerald-300 dark:hover:text-emerald-100">查看我的勘误<ArrowRight size={14} aria-hidden="true"/></a>
   </div>
   <button type="button" aria-label="关闭勘误采纳通知" title="关闭通知" onClick={dismiss} className="shrink-0 -m-2 rounded-md p-3 text-emerald-800/70 hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:text-emerald-300 dark:hover:bg-emerald-900/50"><X size={17} aria-hidden="true"/></button>
  </div>
 </section>;
}
