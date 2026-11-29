import {privacyRedirect} from '../utils/privacyNavigation.js';
import {useEffect,useState} from 'react';
import {api} from '../api';
export function ConsentGate({children}){
 const [ready,setReady]=useState(()=>!api.getCurrentUser()),[error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;if(!api.getCurrentUser()){setReady(true);return;}
  setReady(false);setError(false);
  api.readPrivacyConsent().then(s=>{if(!live)return;if(s?.accepted)setReady(true);else if(s)privacyRedirect();else setError(true);}).catch(()=>{if(live)setError(true);});
  return()=>{live=false;};
 },[retry]);
 if(ready)return children;
 return <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"><section className="max-w-md space-y-4 text-center"><h1 className="text-lg font-semibold">{error?'暂时无法核实协议状态':'正在核实协议状态…'}</h1><p className="text-sm text-slate-500">同意后可使用在线题库及云服务；不同意时仅可退出登录，使用自定义题库进行本地学习。</p>{error&&<button className="text-blue-600 underline" onClick={()=>setRetry(x=>x+1)}>重试</button>}<div className="flex justify-center gap-4 text-sm"><a href="#/account" className="text-blue-600 underline">账号与数据</a><button className="text-blue-600 underline" onClick={()=>api.logout()}>仅本地学习</button></div></section></main>;
}
