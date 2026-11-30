import { useEffect, useId, useRef, useState } from 'react';
import {motionAllowed} from '../utils/studyMotion';
import { ChevronDown, RefreshCw } from 'lucide-react';

export function UpdateNoticeModal({ open, ...props }) {
  if (!open) return null;
  return <UpdateNoticeContent key={props.remoteVersionInfo.version} {...props} />;
}

function UpdateNoticeContent({ currentVersion, remoteVersionInfo, onReload, onClose }) {
  const [reloading, setReloading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [closing,setClosing]=useState(false);
  const backdropRef=useRef(null),panelRef=useRef(null),exitAnimations=useRef([]);
  useEffect(()=>()=>{for(const animation of exitAnimations.current)animation.cancel();},[]);
  const handleClose=()=>{
    if(closing||reloading)return;
    if(!motionAllowed()||!panelRef.current?.animate||!backdropRef.current?.animate){onClose?.();return;}
    setClosing(true);
    const mobile=window.matchMedia('(max-width: 639px)').matches;
    const panel=panelRef.current.animate([{opacity:1},{opacity:0,transform:mobile?'translateY(24px)':'scale(.98) translateY(8px)'}],{duration:180,easing:'ease-in',fill:'forwards'});
    const backdrop=backdropRef.current.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-in',fill:'forwards'});
    exitAnimations.current=[panel,backdrop];
    backdrop.finished.then(()=>onClose?.()).catch(()=>{});
  };
  const titleId = useId();
  const logId = useId();

  const handleReload = async () => {
    if (reloading) return;
    setReloading(true);
    setError('');
    try {
      await onReload?.();
    } catch {
      setError('缓存更新失败，请检查网络后重试。');
      setReloading(false);
    }
  };

  return (
    <div ref={backdropRef}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm qbank-modal-backdrop p-3"
    >
      <div ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ viewTransitionName: 'update-notice-modal' }}
        className="qbank-modal-panel relative isolate flex min-h-0 max-h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border border-transparent bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg md:max-w-2xl"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 -z-10 h-32 w-32 rounded-full bg-blue-100 opacity-50 blur-2xl dark:bg-blue-950/30" />
        <header className="flex shrink-0 items-center gap-3 px-4 pb-3 pt-4 sm:gap-4 sm:px-6 sm:pt-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 shadow-inner dark:bg-blue-950/50 dark:text-blue-400 sm:h-12 sm:w-12">
            <RefreshCw size={23} className="animate-spin-slow" />
          </div>
          <div className="min-w-0">
            <h3 id={titleId} className="break-words text-lg font-bold text-slate-800 dark:text-slate-100 sm:text-xl">发现新版本 {remoteVersionInfo.version}</h3>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">当前版本: {currentVersion}</p>
          </div>
        </header>

        <div className="flex min-h-0 flex-col px-4 sm:px-6">
          <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-100 bg-slate-50 text-left dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/70 px-3 py-2 dark:border-slate-700/70 sm:px-4">
              <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400">更新内容</h4>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={logId}
                onClick={() => setExpanded(value => !value)}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-blue-400 dark:hover:bg-blue-950/50"
              >
                {expanded ? '收起' : '展开全部'}
                <ChevronDown size={15} className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
              </button>
            </div>
            <div
              id={logId}
              role="region"
              aria-label="更新日志"
              tabIndex={0}
              style={{ WebkitOverflowScrolling: 'touch' }}
              className={`min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 py-3 text-sm leading-relaxed text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 dark:text-slate-300 sm:px-4 ${expanded ? 'max-h-[var(--qbank-safe-height)]' : 'max-h-36 sm:max-h-48'} qbank-log-expand`}
            >
              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{remoteVersionInfo.log || '暂无更新说明。'}</p>
            </div>
          </section>
        </div>

        <footer className="shrink-0 px-4 pb-4 pt-3 sm:px-6 sm:pb-5">
          {error && <p role="alert" className="mb-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleReload}
              disabled={reloading||closing}
              className="flex min-w-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-2 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-70 dark:shadow-blue-950/40"
            >
              <RefreshCw size={17} className={reloading ? 'shrink-0 animate-spin' : 'shrink-0'} />
              {reloading ? '正在刷新...' : '立即刷新体验'}
            </button>
            <button
              type="button"
              onClick={handleClose}
              disabled={reloading}
              className="rounded-xl px-2 py-3 text-sm font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              暂不更新
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
