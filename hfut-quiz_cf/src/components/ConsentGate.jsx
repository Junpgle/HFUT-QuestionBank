import {privacyRedirect} from '../utils/privacyNavigation.js';
import {useEffect,useRef,useState} from 'react';
import {api} from '../api';

export function ConsentGate({children}){
 const [ready,setReady]=useState(()=>!api.getCurrentUser()),[localFallback,setLocalFallback]=useState(false),[retry,setRetry]=useState(0);
 const fallbackRef=useRef(false);
 useEffect(()=>{
  let live=true;
  if(!api.getCurrentUser()){
   api.setCloudSyncPaused(false);
   setReady(true);
   setLocalFallback(false);
   fallbackRef.current=false;
   return;
  }
  setReady(false);
  api.readPrivacyConsent().then(status=>{
   if(!live)return;
   if(!api.getCurrentUser()){setReady(true);return;}
   if(status?.accepted){
    const wasFallback=fallbackRef.current;
    api.setCloudSyncPaused(status.cloudSync!==true);
    fallbackRef.current=false;
    setLocalFallback(false);
    setReady(true);
    // Recreate app state from the confirmed consent after an outage so queued
    // local learning data can resume syncing only when the user opted in.
    if(wasFallback)window.location.reload();
   }else if(status){
    api.setCloudSyncPaused(true);
    privacyRedirect();
   }else{
    api.setCloudSyncPaused(true);
    fallbackRef.current=true;
    setLocalFallback(true);
    setReady(true);
   }
  }).catch(()=>{
   if(!live)return;
   if(!api.getCurrentUser()){
    api.setCloudSyncPaused(false);
    setReady(true);
    return;
   }
   // Policy and terms are bundled with the frontend. If the Worker cannot
   // verify consent, keep learning and static online banks available locally.
   api.setCloudSyncPaused(true);
   fallbackRef.current=true;
   setLocalFallback(true);
   setReady(true);
  });
  return()=>{live=false;};
 },[retry]);
 if(!ready)return <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"><p className="text-sm text-slate-500">正在核实账号授权状态…</p></main>;
 return <>
  {localFallback&&<div role="status" className="sticky top-0 z-[10000] border-b border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 shadow-sm dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
   <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
    <div className="min-w-0 flex-1 text-sm leading-6">
     <strong>后端暂不可用，已临时切换为本地学习模式。</strong>
     <span> 云同步和共享统计暂停，学习记录继续保存在本机；在线题库仍可使用。隐私政策和服务条款已随前端提供，可离线查看。</span>
     <span className="ml-2 inline-flex flex-wrap gap-x-3"><a className="underline" href="#/privacy">隐私政策</a><a className="underline" href="#/terms">服务条款</a></span>
    </div>
    <button type="button" className="shrink-0 rounded-lg border border-amber-700/30 px-3 py-1.5 text-sm font-semibold hover:bg-amber-100 dark:hover:bg-amber-900" onClick={()=>setRetry(x=>x+1)}>重试连接</button>
   </div>
  </div>}
  {children}
 </>;
}
