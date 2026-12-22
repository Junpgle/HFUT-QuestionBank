import {Component,useCallback,useEffect,useState,useSyncExternalStore} from 'react';
import {CircleArrowUp,Loader2} from 'lucide-react';
import {forceAppReload} from '../utils/appUpdate.js';
import {describeChunkFailure,isChunkLoadError} from '../utils/chunkRecovery.js';
import {isRouteErrorResponse,useRouteError} from 'react-router-dom';
import {LoadingProgress} from './LoadingProgress.jsx';
import {getResourceLoadSnapshot,subscribeResourceLoad} from '../utils/resourceLoadProgress.js';

const NOOP_SUBSCRIBE = () => () => {};
const EMPTY_SNAPSHOT = () => null;

export function RouteLoading({loadKey,resource,title,detail}={}) {
  const subscribe = useCallback(
    listener => (loadKey ? subscribeResourceLoad(loadKey,listener) : NOOP_SUBSCRIBE(listener)),
    [loadKey],
  );
  const getSnapshot = useCallback(
    () => (loadKey ? getResourceLoadSnapshot(loadKey) : EMPTY_SNAPSHOT()),
    [loadKey],
  );
  const snapshot = useSyncExternalStore(subscribe,getSnapshot,EMPTY_SNAPSHOT);
  const hasMeasuredResources = Boolean(snapshot && snapshot.total > 0);
  const resolvedTitle = title || (resource ? `正在加载${resource}` : '正在加载应用资源');

  let resolvedDetail;
  let statusLabel = 'Qbank';
  let progress;
  let indeterminate = true;

  if (hasMeasuredResources) {
    resolvedDetail = snapshot.completed < snapshot.total
      ? `正在下载${snapshot.pendingLabel || '页面模块'}（已完成 ${snapshot.completed}/${snapshot.total} 项资源）`
      : `资源已下载完成（${snapshot.completed}/${snapshot.total}），正在初始化${resource || '页面组件'}…`;
    statusLabel = `Qbank · ${snapshot.completed}/${snapshot.total} 项`;
    progress = snapshot.percent;
    indeterminate = false;
  } else {
    resolvedDetail = detail || (resource ? `正在加载${resource}组件与必要资源…` : '正在加载页面组件与必要资源，完成后会自动进入 Qbank。');
  }

  return (
    <LoadingProgress
      title={resolvedTitle}
      detail={resolvedDetail}
      progress={progress}
      indeterminate={indeterminate}
      statusLabel={statusLabel}
      slowHint="当前网络环境较差，建议切换移动或电信网络再试。"
      slowThresholdMs={20000}
    />
  );
}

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
  const [online,setOnline]=useState(()=>typeof navigator==='undefined'?true:navigator.onLine!==false);
  useEffect(()=>{
    const onOnline=()=>setOnline(true);
    const onOffline=()=>setOnline(false);
    window.addEventListener('online',onOnline);
    window.addEventListener('offline',onOffline);
    return ()=>{
      window.removeEventListener('online',onOnline);
      window.removeEventListener('offline',onOffline);
    };
  },[]);
  const missing=!error||isRouteErrorResponse(error)&&error.status===404;
  const message=typeof error?.message==='string'?error.message:'';
  const chunkFailure=isChunkLoadError(error);
  const chunkInfo=chunkFailure?describeChunkFailure(error,{online}):null;
  const [recoveryHref]=useState(()=>{
    const recovery=new URL('./recovery.html',window.location.href);
    recovery.searchParams.set('__qbank_refresh',String(Date.now()));
    return recovery.href;
  });
  useEffect(()=>{if(error)console.error('Qbank route failure',error);},[error]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-3 dark:bg-slate-950">
      <div className="text-3xl">🙈</div>
      <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">{missing?'页面不存在':chunkFailure?'应用资源加载失败':'页面运行异常'}</h1>
      <p className="max-w-md text-slate-500 dark:text-slate-400">{missing?'请检查链接，或返回主页。':chunkInfo?chunkInfo.summary:'请重新加载应用；若问题仍存在，可查看错误信息。'}</p>
      {chunkInfo&&(
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 text-left text-sm space-y-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200">可能原因</p>
            <ul className="mt-1 list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-400">
              {chunkInfo.reasons.map(reason=><li key={reason}>{reason}</li>)}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-200">解决方法</p>
            <ol className="mt-1 list-decimal pl-5 space-y-1 text-slate-600 dark:text-slate-400">
              {chunkInfo.steps.map(step=><li key={step}>{step}</li>)}
            </ol>
          </div>
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={refresh} disabled={refreshing} className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold disabled:opacity-60">{refreshing?<Loader2 size={16} className="animate-spin" aria-hidden="true"/>:<CircleArrowUp size={16} aria-hidden="true"/>}{refreshing?'正在升级…':'强制升级'}</button>
        <a href="./#/" className="px-4 py-2 bg-slate-200 text-slate-700 rounded-xl font-semibold dark:bg-slate-800 dark:text-slate-200">返回主页</a>
        <a href="./#/report" className="px-4 py-2 bg-slate-200 text-slate-700 rounded-xl font-semibold dark:bg-slate-800 dark:text-slate-200">前往报表</a>
      </div>
      {refreshError&&<p role="alert" className="text-sm text-red-600 dark:text-red-400">{refreshError}</p>}
      <a href={recoveryHref} className="text-sm text-blue-600 dark:text-blue-400 underline">独立恢复页面</a>
      {!missing&&<details className="max-w-md break-all text-left text-xs text-slate-500 dark:text-slate-400">
        <summary className="cursor-pointer text-center">错误详情（仅在本机显示）</summary>
        <p className="mt-2">{message||'未知运行异常'}</p>
      </details>}
    </div>
  );
}

export class OptionalChunkBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn(`可选模块加载失败（${this.props.label || '未知模块'}）`, error);
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
