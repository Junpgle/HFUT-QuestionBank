import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, X } from 'lucide-react';

const SLOW_HINT_DELAY_MS = 8000;

const MODAL_SIZE_CLASS = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  '2xl': 'sm:max-w-2xl',
  '4xl': 'sm:max-w-lg md:max-w-4xl',
};

function LoadingOrErrorBody({ title, error, onRetry, onClose, compact = false }) {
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
    <div
      className={
        'flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto text-center ' +
        (compact ? 'px-4 py-6' : 'px-6 py-10')
      }
    >
      {error ? (
        <div role="alert" className="flex max-w-sm flex-col items-center">
          <span
            className={
              'flex items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300 ' +
              (compact ? 'h-10 w-10' : 'h-12 w-12')
            }
          >
            <AlertCircle size={compact ? 20 : 24} aria-hidden="true" />
          </span>
          <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
            {title}加载失败
          </h3>
          <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">
            当前网络可能不稳定，未能加载页面组件，请检查网络后重试。
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <RefreshCw size={14} aria-hidden="true" />
              重新加载
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-9 items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                关闭
              </button>
            )}
          </div>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="flex w-full max-w-xs flex-col items-center">
          <span
            className={
              'flex items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300 ' +
              (compact ? 'h-10 w-10' : 'h-12 w-12')
            }
          >
            <Loader2 size={compact ? 20 : 24} className="animate-spin" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
            正在加载{title}…
          </p>
          <div
            className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            aria-hidden="true"
          >
            <div className="qbank-loading-sweep h-full rounded-full bg-blue-500" />
          </div>
          {slowHintVisible && (
            <p
              role="note"
              className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2 text-xs leading-5 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              当前网络较慢，仍在努力加载中；若长时间无响应，可关闭后重试。
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function LazyModalLoading({ title, subtitle, size = 'md', error, onRetry, onClose }) {
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const widthClass = MODAL_SIZE_CLASS[size] || MODAL_SIZE_CLASS.md;

  return (
    <div
      style={{ viewTransitionName: 'modal-backdrop' }}
      className="qbank-modal-backdrop fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={!error}
        style={{ viewTransitionName: 'modal' }}
        className={`qbank-modal-panel flex w-full ${widthClass} flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white text-slate-900 shadow-2xl sm:rounded-3xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`关闭${title}`}
              className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </header>
        <LoadingOrErrorBody title={title} error={error} onRetry={onRetry} onClose={onClose} />
      </section>
    </div>
  );
}

export function LazyDialogLoading({ title, subtitle, dialogAttr, dialogClassName, error, onRetry, onClose }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();

    const onBackdropClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) onCloseRef.current?.();
    };
    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) dialog.addEventListener('click', onBackdropClick);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (!supportsClosedBy) dialog.removeEventListener('click', onBackdropClick);
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' })}
      {...dialogAttr}
      aria-labelledby={titleId}
      aria-busy={!error}
      className={dialogClassName}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`关闭${title}`}
              className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </header>
        <LoadingOrErrorBody title={title} error={error} onRetry={onRetry} onClose={onClose} />
      </div>
    </dialog>
  );
}

function MobileSearchLoadingSheet({ error, onRetry, onClose }) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="题目搜索"
      aria-busy={!error}
      data-qbank-mobile-search
      className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-slate-50 p-3 text-slate-900 md:hidden dark:bg-slate-950 dark:text-slate-100"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="min-w-0">
          <h2 className="font-bold text-slate-900 dark:text-slate-100">题目搜索</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">搜索题干、选项和解析</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X size={19} aria-hidden="true" />
          </button>
        )}
      </header>
      <LoadingOrErrorBody title="搜索面板" error={error} onRetry={onRetry} onClose={onClose} compact />
    </section>
  );
}

export function LazySearchPanelLoading({ mobileOnly = false, desktopOnly = false, error, onRetry, onClose }) {
  if (mobileOnly) {
    return <MobileSearchLoadingSheet error={error} onRetry={onRetry} onClose={onClose} />;
  }

  if (desktopOnly) {
    return (
      <div className="hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block dark:border-slate-700 dark:bg-slate-900">
        <LoadingOrErrorBody title="搜索面板" error={error} onRetry={onRetry} onClose={onClose} compact />
      </div>
    );
  }

  return null;
}
