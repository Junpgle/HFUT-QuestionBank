import {useEffect,useState} from 'react';
import {CircleArrowUp,Loader2} from 'lucide-react';
import {forceAppReload} from '../utils/appUpdate.js';
import {isRouteErrorResponse,useRouteError} from 'react-router-dom';
import {LoadingProgress} from './LoadingProgress.jsx';

export const RouteLoading = () => (
  <LoadingProgress
    title="正在加载应用资源"
    detail="正在加载页面组件与必要资源，完成后会自动进入 Qbank。"
    indeterminate
  />
);

export function RouteError(){
  const error=useRouteError();
  const [refreshing,setRefreshing]=useState(false);
  const [refreshError,setRefreshError]=useState('');
  const refresh=async()=>{
    if(refreshing)return;
    setRefreshing(true);setRefreshError('');
    try{await forceAppReload();}
    catch{setRefreshError('升级失败，请检查网络，或使用独立恢复页面。');setRefreshing(false);}
  };
  const missing=!error||isRouteErrorResponse(error)&&error.status===404;
  const message=typeof error?.message==='string'?error.message:'';
  const chunkFailure=/dynamically imported module|loading chunk|importing a module script|module script failed|failed to fetch.*module|preload css/i.test(message);
  const recovery=new URL('./recovery.html',window.location.href);
  recovery.searchParams.set('__qbank_refresh',String(Date.now()));
  useEffect(()=>{if(error)console.error('Qbank route failure',error);},[error]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-3 dark:bg-slate-950">
      <div className="text-3xl">🙈</div>
      <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{missing?'页面不存在':chunkFailure?'应用资源加载失败':'页面运行异常'}</h1>
      <p className="text-slate-500 dark:text-slate-400">{missing?'请检查链接，或返回主页。':chunkFailure?'可能是版本更新后的资源缓存冲突。':'请重新加载应用；若问题仍存在，可查看错误信息。'}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={refresh} disabled={refreshing} className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold disabled:opacity-60">{refreshing?<Loader2 size={16} className="animate-spin" aria-hidden="true"/>:<CircleArrowUp size={16} aria-hidden="true"/>}{refreshing?'正在升级…':'强制升级'}</button>
        <a href="./#/" className="px-4 py-2 bg-slate-200 text-slate-700 rounded-xl font-semibold dark:bg-slate-800 dark:text-slate-200">返回主页</a>
        <a href="./#/report" className="px-4 py-2 bg-slate-200 text-slate-700 rounded-xl font-semibold dark:bg-slate-800 dark:text-slate-200">前往报表</a>
      </div>
      {refreshError&&<p role="alert" className="text-sm text-red-600 dark:text-red-400">{refreshError}</p>}
      <a href={recovery.href} className="text-sm text-blue-600 dark:text-blue-400 underline">独立恢复页面</a>
      {!missing&&<details className="max-w-md break-all text-left text-xs text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer text-center">错误详情（仅在本机显示）</summary>
        <p className="mt-2">{message||'未知运行异常'}</p>
      </details>}
    </div>
  );
}
