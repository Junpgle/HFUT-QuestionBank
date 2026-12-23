import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { ICON_BUTTON } from './ui/styles.js';
import { markAnnouncementDismissed } from './examReminder.js';
import { AnnouncementMarkdown } from './AnnouncementMarkdown.jsx';

const tones = {
  info: {
    icon: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    title: 'text-sky-950 dark:text-sky-100',
    body: 'text-sky-900/90 dark:text-sky-100/90',
    emphasis: 'bg-sky-50 text-sky-950 dark:bg-sky-950/40 dark:text-sky-100'
  },
  warning: {
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    title: 'text-amber-950 dark:text-amber-100',
    body: 'text-slate-700 dark:text-slate-300',
    emphasis: 'bg-amber-50 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100'
  },
  urgent: {
    icon: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    title: 'text-slate-950 dark:text-slate-50',
    body: 'text-slate-700 dark:text-slate-300',
    emphasis: 'bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
  }
};

export function ExamUpdateReminder({ open, announcement, onClose }) {
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const panelRef = useRef(null);
  const finish = () => {
    if (dontShowAgain && announcement?.rememberDismissal !== false) markAnnouncementDismissed(announcement);
    onClose?.();
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    setDontShowAgain(false);
  }, [announcement?.id]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); finishRef.current(); }
    };
    window.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, announcement?.id]);
  if (!open || !announcement) return null;

  const tone = tones[announcement.level] || tones.warning;
  const Icon = announcement.level === 'info' ? Info : AlertTriangle;
  const titleId = 'qbank-announcement-modal-' + String(announcement.id || 'item').replace(/[^a-zA-Z0-9_-]/g, '-') + '-title';

  return (
    <div className="qbank-modal-backdrop fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4 dark:bg-black/70" onClick={finish}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
        className="qbank-modal-panel flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-t-card border border-slate-200/90 bg-white p-5 pb-[max(1.25rem,var(--qbank-safe-bottom))] shadow-pop outline-none sm:max-w-2xl sm:rounded-card sm:p-6 lg:max-w-3xl 2xl:max-w-4xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3">
          <span className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' + tone.icon}>
            <Icon size={22} aria-hidden="true"/>
          </span>
          <h2 id={titleId} className={'min-w-0 flex-1 pt-1.5 text-[1.0625rem] font-semibold leading-6 ' + tone.title}>
            {announcement.title}
          </h2>
          <button type="button" aria-label="关闭公告" onClick={finish} className={ICON_BUTTON + ' -mr-2 -mt-2'}>
            <X size={18} aria-hidden="true"/>
          </button>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-6">
          <AnnouncementMarkdown content={announcement.content} className={tone.body}/>
          {announcement.emphasis && (
            <div className={'rounded-xl px-4 py-3 ' + tone.emphasis}>
              <AnnouncementMarkdown content={announcement.emphasis}/>
            </div>
          )}
          {(announcement.footerText || announcement.footerLinkText) && (
            <div className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              {announcement.footerText && <AnnouncementMarkdown content={announcement.footerText}/>}
              {announcement.footerLinkText && announcement.footerLinkUrl && (
                <a href={announcement.footerLinkUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {announcement.footerLinkText}
                </a>
              )}
            </div>
          )}
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {announcement.rememberDismissal !== false ? (
            <label className="flex cursor-pointer items-center gap-2 self-start text-[0.8125rem] text-slate-600 sm:self-auto dark:text-slate-400">
              <input type="checkbox" checked={dontShowAgain} onChange={event => setDontShowAgain(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"/>
              不再自动弹出此公告
            </label>
          ) : <span/>}
          <Button variant="primary" onClick={finish} className="w-full sm:w-auto">
            <Check size={16} aria-hidden="true"/>我知道了
          </Button>
        </div>
      </div>
    </div>
  );
}
