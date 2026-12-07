import { cn } from './styles.js';

// 统一的提醒条：着色底 + 同色前景，用于考前提醒、云同步提示、站内通知。
const TONES = {
  warning: {
    frame: 'border-rose-200/80 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-100',
    tile: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200',
    body: 'text-rose-900/90 dark:text-rose-100/90',
  },
  info: {
    frame: 'border-sky-200/80 bg-sky-50 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100',
    tile: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-200',
    body: 'text-sky-900/90 dark:text-sky-100/90',
  },
  notice: {
    frame: 'border-amber-200/80 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100',
    tile: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200',
    body: 'text-amber-900/90 dark:text-amber-100/90',
  },
  success: {
    frame: 'border-emerald-200/80 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100',
    tile: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200',
    body: 'text-emerald-900/90 dark:text-emerald-100/90',
  },
};

export function Banner({ tone = 'info', icon: Icon, actions, className = '', children, ...props }) {
  const styles = TONES[tone] || TONES.info;
  return (
    <section
      className={cn('flex items-start gap-3 rounded-2xl border px-3.5 py-3 sm:px-5 sm:py-4', styles.frame, className)}
      {...props}
    >
      {Icon && (
        <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', styles.tile)}>
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <div className={cn('min-w-0 flex-1 space-y-1 text-sm leading-[22px] sm:space-y-1.5 sm:leading-6', styles.body)}>{children}</div>
      {actions}
    </section>
  );
}
