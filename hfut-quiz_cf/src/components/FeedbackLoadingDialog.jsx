import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  X,
} from 'lucide-react';

const GITHUB_NEW_ISSUE_URL = 'https://github.com/Junpgle/HFUT-QuestionBank/issues/new';
const SLOW_HINT_DELAY_MS = 8000;

export function FeedbackDialogShell({ open, busy = false, loading = false, onClose, children }) {
  const uid = useId();
  const dialogTitleId = `${uid}-dialog-title`;
  const dialogRef = useRef(null);
  const busyRef = useRef(busy);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    busyRef.current = busy;
    onCloseRef.current = onClose;
  }, [busy, onClose]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();

    const viewport = window.visualViewport;
    const resize = () => {
      if (!viewport) return;
      dialog.style.setProperty('--feedback-viewport-height', `${viewport.height}px`);
      dialog.style.setProperty('--feedback-viewport-top', `${viewport.offsetTop}px`);
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);

    // Light-dismiss fallback for browsers without <dialog closedby="any"> support (e.g. Safari).
    const onBackdropClick = (event) => {
      if (event.target !== dialog || busyRef.current) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) onCloseRef.current();
    };
    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) dialog.addEventListener('click', onBackdropClick);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      if (!supportsClosedBy) dialog.removeEventListener('click', onBackdropClick);
      if (dialog.open) dialog.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: busy ? 'none' : 'any' })}
      data-qbank-feedback-dialog
      aria-labelledby={dialogTitleId}
      aria-busy={loading || busy}
      className="qbank-feedback-dialog qbank-native-dialog rounded-3xl border border-slate-200/80 bg-white text-slate-800 shadow-2xl backdrop:bg-slate-950/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <MessageSquarePlus size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={dialogTitleId} className="text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
                反馈与建议
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                公开反馈将转为 GitHub Issue，维护者回复会自动同步到「我的反馈」。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!busy) onClose();
            }}
            disabled={busy}
            aria-label="关闭反馈窗口"
            className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function FeedbackLoadingBody({ error, onRetry }) {
  const [slowHintVisible, setSlowHintVisible] = useState(false);

  useEffect(() => {
    if (error) return undefined;
    const timer = window.setTimeout(() => {
      setSlowHintVisible(true);
    }, SLOW_HINT_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      setSlowHintVisible(false);
    };
  }, [error]);

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-10 text-center">
      {error ? (
        <div role="alert" className="flex max-w-sm flex-col items-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300">
            <AlertCircle size={24} aria-hidden="true" />
          </span>
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">
            反馈界面加载失败
          </h3>
          <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">
            当前网络可能不稳定，未能加载反馈组件，请检查网络后重试。
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <RefreshCw size={15} aria-hidden="true" />
              重新加载
            </button>
            <a
              href={GITHUB_NEW_ISSUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              前往 GitHub 提交
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="flex w-full max-w-sm flex-col items-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
            <Loader2 size={24} className="animate-spin" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-bold text-slate-900 dark:text-slate-100">
            正在加载反馈界面…
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            正在获取组件资源，完成后将自动显示
          </p>
          <div
            className="mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            aria-hidden="true"
          >
            <div className="qbank-loading-sweep h-full rounded-full bg-blue-500" />
          </div>
          {slowHintVisible && (
            <p
              role="note"
              className="mt-5 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-5 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              当前网络较慢，仍在努力加载中；若长时间无响应，可稍后重试或前往 GitHub 提交。
            </p>
          )}
        </div>
      )}
    </div>
  );
}
