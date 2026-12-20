import {privacyRedirect} from '../utils/privacyNavigation.js';
import {useEffect,useState} from 'react';
import {api} from '../api';
import {PRIVACY_POLICY_VERSION} from '../utils/privacyVersion.js';

const POLICY_VERSION=PRIVACY_POLICY_VERSION;
const BACKEND_NOTICE_SESSION_KEY='qbank.backend-unavailable-notice';
let backendNoticeShownInTab=false;

function hasCurrentLocalConsent(status){
 return status?.accepted===true&&status?.version===POLICY_VERSION;
}

function isExplicitLocalMode(status){
 return status?.localOnly===true||status?.mode==='local'||status?.cloudSync===false;
}

function shouldShowBackendNoticeOnce(){
 if(backendNoticeShownInTab)return false;
 try{
  if(window.sessionStorage.getItem(BACKEND_NOTICE_SESSION_KEY)==='1'){
   backendNoticeShownInTab=true;
   return false;
  }
  window.sessionStorage.setItem(BACKEND_NOTICE_SESSION_KEY,'1');
 }catch{ /* ignore */ }
 backendNoticeShownInTab=true;
 return true;
}

function clearBackendNoticeHistory(){
 backendNoticeShownInTab=false;
 try{window.sessionStorage.removeItem(BACKEND_NOTICE_SESSION_KEY);}catch{ /* ignore */ }
}

export function ConsentGate({children,active=true}){
 const cachedAtMount=api.getCachedPrivacyConsent();
 const cachedAtMountValid=!!api.getCurrentUser()&&hasCurrentLocalConsent(cachedAtMount);
 const [ready,setReady]=useState(()=>!api.getCurrentUser()||cachedAtMountValid);
 const [showCloudSyncPausedNotice,setShowCloudSyncPausedNotice]=useState(false);
 const [needsLocalConsent,setNeedsLocalConsent]=useState(false);
 const [localConsentChecked,setLocalConsentChecked]=useState(false);
 const [retry,setRetry]=useState(0);

 useEffect(()=>{
  if(!active)return;
  let live=true;
  const user=api.getCurrentUser();
  if(!user){
   api.setCloudSyncPaused(false);
   setReady(true);
   setShowCloudSyncPausedNotice(false);
   setNeedsLocalConsent(false);
   clearBackendNoticeHistory();
   return;
  }

  const cached=api.getCachedPrivacyConsent();
  const cachedValid=hasCurrentLocalConsent(cached);
  const intentionalLocalMode=cachedValid&&isExplicitLocalMode(cached);
  // Never upload using a browser cache alone. A live server response must
  // confirm cloud-sync permission for this session.
  api.setCloudSyncPaused(true);
  if(cachedValid){
   // Keep the app usable from its valid local consent while verification runs.
   // Do not flash an outage notice merely because the request is still pending.
   setReady(true);
   setNeedsLocalConsent(false);
  }else{
   setReady(false);
   setNeedsLocalConsent(false);
  }

  api.readPrivacyConsent().then(status=>{
   if(!live)return;
   if(!api.getCurrentUser()){setReady(true);setShowCloudSyncPausedNotice(false);clearBackendNoticeHistory();return;}
   if(status?.accepted){
    clearBackendNoticeHistory();
    api.setCloudSyncPaused(status.cloudSync!==true);
    if(status.cloudSync===true)window.dispatchEvent(new Event('qbank:cloud-sync-ready'));
    setShowCloudSyncPausedNotice(false);
    setNeedsLocalConsent(false);
    setReady(true);
   }else if(status){
    if(cachedValid&&intentionalLocalMode&&status.state!=='withdrawn'){
     // The user explicitly chose local-only mode. The backend is reachable;
     // this is a preference, not an outage.
     api.rememberLocalPrivacyConsent(cached);
     api.setCloudSyncPaused(true);
     clearBackendNoticeHistory();
     setShowCloudSyncPausedNotice(false);
     setNeedsLocalConsent(false);
     setReady(true);
    }else{
     clearBackendNoticeHistory();
     setShowCloudSyncPausedNotice(false);
     api.setCloudSyncPaused(true);
     privacyRedirect();
    }
   }else{
    if(!api.getCurrentUser()){setReady(true);clearBackendNoticeHistory();return;}
    api.setCloudSyncPaused(true);
    // Users without a cached consent see the local-consent dialog below.
    // Only previously cloud-enabled users need the additional status notice.
    if(cachedValid&&!intentionalLocalMode){
     const shouldShowNotice=shouldShowBackendNoticeOnce();
    setShowCloudSyncPausedNotice(current=>current||shouldShowNotice);
    }else{
     setShowCloudSyncPausedNotice(false);
    }
    setNeedsLocalConsent(!cachedValid);
    setReady(true);
   }
  }).catch(()=>{
   if(!live)return;
   if(!api.getCurrentUser()){
    api.setCloudSyncPaused(false);
    setReady(true);
    setShowCloudSyncPausedNotice(false);
    clearBackendNoticeHistory();
    return;
   }
   api.setCloudSyncPaused(true);
   // A local-only choice is not evidence of an outage. For users with no
   // cached consent, the confirmation dialog already explains the fallback.
   if(cachedValid&&!intentionalLocalMode){
    const shouldShowNotice=shouldShowBackendNoticeOnce();
     setShowCloudSyncPausedNotice(current=>current||shouldShowNotice);
   }else{
    setShowCloudSyncPausedNotice(false);
   }
   setNeedsLocalConsent(!cachedValid);
   setReady(true);
  });
  return()=>{live=false;};
 },[retry,active]);

 const acceptLocally=()=>{
  const status=api.acceptLocalPrivacyConsent();
  if(!status)return;
  api.setCloudSyncPaused(true);
  setNeedsLocalConsent(false);
  setLocalConsentChecked(false);
  setShowCloudSyncPausedNotice(false);
  setReady(true);
 };

 if(!ready&&!active)return null;
 if(!ready)return <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"><p className="text-sm text-slate-500">正在核实账号授权状态…</p></main>;
 return <>
  {active&&showCloudSyncPausedNotice&&<div role="status" data-consent-notice className="sticky top-0 z-[10000] shrink-0 border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-sm dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
   <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
    <div className="min-w-0 flex-1 text-sm leading-6">
     <strong>暂时无法核实云端授权，已暂停云同步。</strong>
     <span> 本地学习记录保存在本机，在线题库仍可使用；连接恢复后会重新核实授权。</span>
     <span className="ml-2 inline-flex flex-wrap gap-x-3"><a className="underline" href="#/privacy">隐私政策</a><a className="underline" href="#/terms">服务条款</a></span>
    </div>
    <div className="flex shrink-0 items-center gap-2">
     <button type="button" className="rounded-lg border border-amber-700/30 px-3 py-1.5 text-sm font-semibold hover:bg-amber-100 dark:hover:bg-amber-900" onClick={()=>setRetry(x=>x+1)}>重试连接</button>
     <button type="button" aria-label="关闭提示" title="关闭提示" className="-my-1.5 -mr-1.5 rounded-lg px-3 py-1.5 text-xl leading-6 text-amber-900/70 hover:bg-amber-100 dark:text-amber-100/70 dark:hover:bg-amber-900" onClick={()=>setShowCloudSyncPausedNotice(false)}>×</button>
    </div>
   </div>
  </div>}
  {active&&needsLocalConsent&&<div className="fixed inset-0 z-[10001] flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4">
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
