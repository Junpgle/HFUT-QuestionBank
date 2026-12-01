import {privacyRedirect} from '../utils/privacyNavigation.js';
import {useEffect,useRef,useState} from 'react';
import {api} from '../api';

const POLICY_VERSION='2026-11-29-v3';
function hasCurrentLocalConsent(status){
 return status?.accepted===true&&status?.version===POLICY_VERSION;
}

export function ConsentGate({children}){
 const cachedAtMount=api.getCachedPrivacyConsent();
 const cachedAtMountValid=!!api.getCurrentUser()&&hasCurrentLocalConsent(cachedAtMount);
 const [ready,setReady]=useState(()=>!api.getCurrentUser()||cachedAtMountValid);
 const [localFallback,setLocalFallback]=useState(cachedAtMountValid);
 const [needsLocalConsent,setNeedsLocalConsent]=useState(false);
 const [localConsentChecked,setLocalConsentChecked]=useState(false);
 const [retry,setRetry]=useState(0);
 const fallbackRef=useRef(cachedAtMountValid);

 useEffect(()=>{
  let live=true;
  const user=api.getCurrentUser();
  if(!user){
   api.setCloudSyncPaused(false);
   setReady(true);
   setLocalFallback(false);
   setNeedsLocalConsent(false);
   fallbackRef.current=false;
   return;
  }

  const cached=api.getCachedPrivacyConsent();
  const cachedValid=hasCurrentLocalConsent(cached);
  // Never upload using a browser cache alone. A live server response must
  // confirm cloud-sync permission for this session.
  api.setCloudSyncPaused(true);
  if(cachedValid){
   fallbackRef.current=true;
   setReady(true);
   setLocalFallback(true);
   setNeedsLocalConsent(false);
  }else{
   setReady(false);
   setLocalFallback(false);
   setNeedsLocalConsent(false);
  }

  api.readPrivacyConsent().then(status=>{
   if(!live)return;
   if(!api.getCurrentUser()){setReady(true);return;}
   if(status?.accepted){
    const wasFallback=fallbackRef.current;
    api.setCloudSyncPaused(status.cloudSync!==true);
    fallbackRef.current=false;
    setLocalFallback(false);
    setNeedsLocalConsent(false);
    setReady(true);
    // The app may already have rendered in local mode. Reload only after the
    // server confirms the user's current cloud-sync choice.
    if(wasFallback)window.location.reload();
   }else if(status){
    if(cachedValid&&cached?.localOnly&&status.state!=='withdrawn'){
     // The server has no online consent record for this offline-only choice.
     // Preserve it for local use, but never treat it as cloud authorization.
     api.rememberLocalPrivacyConsent(cached);
     api.setCloudSyncPaused(true);
     fallbackRef.current=true;
     setLocalFallback(true);
     setNeedsLocalConsent(false);
     setReady(true);
    }else{
     api.setCloudSyncPaused(true);
     privacyRedirect();
    }
   }else{
    if(!api.getCurrentUser()){setReady(true);return;}
    api.setCloudSyncPaused(true);
    fallbackRef.current=true;
    setLocalFallback(true);
    setNeedsLocalConsent(!cachedValid);
    setReady(true);
   }
  }).catch(()=>{
   if(!live)return;
   if(!api.getCurrentUser()){
    api.setCloudSyncPaused(false);
    setReady(true);
    return;
   }
   api.setCloudSyncPaused(true);
   fallbackRef.current=true;
   setLocalFallback(true);
   // Reuse a valid cached consent. Ask locally only when this browser has no
   // current-policy record to rely on.
   setNeedsLocalConsent(!cachedValid);
   setReady(true);
  });
  return()=>{live=false;};
 },[retry]);

 const acceptLocally=()=>{
  const status=api.acceptLocalPrivacyConsent();
  if(!status)return;
  api.setCloudSyncPaused(true);
  fallbackRef.current=true;
  setNeedsLocalConsent(false);
  setLocalConsentChecked(false);
  setLocalFallback(true);
  setReady(true);
 };

 if(!ready)return <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"><p className="text-sm text-slate-500">正在核实账号授权状态…</p></main>;
 return <>
  {localFallback&&<div role="status" className="sticky top-0 z-[10000] border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-sm dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
   <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
    <div className="min-w-0 flex-1 text-sm leading-6">
     <strong>后端暂不可用，已切换为本地学习模式。</strong>
     <span> 已保存的本地授权继续有效；云同步和共享统计暂停，学习记录保存在本机，在线题库仍可使用。云同步须在后端恢复后重新核实。</span>
     <span className="ml-2 inline-flex flex-wrap gap-x-3"><a className="underline" href="#/privacy">隐私政策</a><a className="underline" href="#/terms">服务条款</a></span>
    </div>
    <button type="button" className="shrink-0 rounded-lg border border-amber-700/30 px-3 py-1.5 text-sm font-semibold hover:bg-amber-100 dark:hover:bg-amber-900" onClick={()=>setRetry(x=>x+1)}>重试连接</button>
   </div>
  </div>}
  {needsLocalConsent&&<div className="fixed inset-0 z-[10001] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4">
   <section role="dialog" aria-modal="true" aria-labelledby="offline-consent-title" className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-6">
    <div className="mb-4 flex items-center gap-3">
     <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"><span aria-hidden="true">!</span></div>
     <div><h2 id="offline-consent-title" className="text-lg font-bold">离线授权确认</h2><p className="text-xs text-slate-500 dark:text-slate-400">暂时无法连接 Qbank 后端</p></div>
    </div>
    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">本机没有当前版本的授权记录。你可以阅读随网站提供的隐私政策和服务条款，并仅在本机继续使用 Qbank。</p>
    <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600 dark:bg-slate-800 dark:text-slate-300">此授权只保存在当前浏览器，不代表已同意云端处理个人信息。离线期间不会启用云同步或共享统计；在线题库仍可使用。后端恢复后，如需云同步，再在线确认即可。</p>
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm"><a className="text-blue-600 underline dark:text-blue-400" href="#/privacy" target="_blank" rel="noreferrer">阅读隐私政策</a><a className="text-blue-600 underline dark:text-blue-400" href="#/terms" target="_blank" rel="noreferrer">阅读服务条款</a></div>
    <label className="mt-5 flex cursor-pointer items-start gap-2 text-sm leading-6"><input type="checkbox" className="mt-1.5 accent-blue-600" checked={localConsentChecked} onChange={e=>setLocalConsentChecked(e.target.checked)}/><span>我已阅读并同意隐私政策和服务条款，并知悉当前仅以本地模式使用。</span></label>
    <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800" onClick={()=>api.logout()}>退出登录</button><button type="button" disabled={!localConsentChecked} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50" onClick={acceptLocally}>同意并以本地模式继续</button></div>
   </section>
  </div>}
  {children}
 </>;
}
