import { AlertTriangle, Info } from 'lucide-react';

const tones = {
  info: {
    frame: 'border-sky-200 bg-sky-50/80 dark:border-sky-900/60 dark:bg-sky-950/25',
    icon: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    title: 'text-sky-950 dark:text-sky-100',
    body: 'text-sky-900/90 dark:text-sky-100/90',
    subtle: 'text-sky-800 dark:text-sky-200',
    emphasis: 'bg-sky-100/80 text-sky-950 dark:bg-sky-900/40 dark:text-sky-100'
  },
  warning: {
    frame: 'border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/20',
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    title: 'text-amber-950 dark:text-amber-100',
    body: 'text-amber-900/90 dark:text-amber-100/90',
    subtle: 'text-amber-800 dark:text-amber-200',
    emphasis: 'bg-amber-100/80 text-amber-950 dark:bg-amber-900/40 dark:text-amber-100'
  },
  urgent: {
    frame: 'border-rose-200 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/25',
    icon: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    title: 'text-rose-950 dark:text-rose-100',
    body: 'text-rose-900/90 dark:text-rose-100/90',
    subtle: 'text-rose-800 dark:text-rose-200',
    emphasis: 'bg-rose-100/80 text-rose-950 dark:bg-rose-900/40 dark:text-rose-100'
  }
};

export function AnnouncementBanner({ announcement, children }) {
  if (!announcement) return null;
  const tone = tones[announcement.level] || tones.warning;
  const Icon = announcement.level === 'info' ? Info : AlertTriangle;
  const titleId = 'qbank-announcement-' + String(announcement.id || 'item').replace(/[^a-zA-Z0-9_-]/g, '-') + '-title';
  const paragraphs = String(announcement.content || '').split(/\n\s*\n/).map(value => value.trim()).filter(Boolean);

  return (
    <section aria-labelledby={titleId} className={'lg:col-span-12 rounded-2xl border p-4 sm:p-5 ' + tone.frame}>
      <div className="flex items-start gap-3">
        <span className={'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ' + tone.icon}>
          <Icon size={20} aria-hidden="true"/>
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id={titleId} className={'text-sm sm:text-base font-bold ' + tone.title}>{announcement.title}</h2>
            {announcement.dateLabel && <span className={'text-xs ' + tone.subtle}>{announcement.dateLabel}</span>}
          </div>
          {paragraphs.map((paragraph, index) => (
            <p key={index} className={'text-sm leading-relaxed ' + tone.body}>{paragraph}</p>
          ))}
          {announcement.emphasis && (
            <p className={'rounded-xl px-4 py-3 text-sm font-semibold leading-relaxed ' + tone.emphasis}>{announcement.emphasis}</p>
          )}
          {(announcement.footerText || announcement.footerLinkText) && (
            <p className={'text-xs leading-relaxed ' + tone.subtle}>
              {announcement.footerText}{announcement.footerText && announcement.footerLinkText ? ' ' : ''}
              {announcement.footerLinkText && announcement.footerLinkUrl && (
                <a href={announcement.footerLinkUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {announcement.footerLinkText}
                </a>
              )}
            </p>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}
