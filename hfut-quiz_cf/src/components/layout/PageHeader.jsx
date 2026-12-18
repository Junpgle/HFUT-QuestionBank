export function PageHeader({ icon: Icon, title, subtitle, meta, actions, className = '' }) {
  return (
    <div className={`app-container flex flex-col gap-4 pb-2 pt-8 sm:flex-row sm:items-end sm:justify-between md:pt-12 ${className}`}>
      <div className="min-w-0 flex-1">
        {meta && <p className="mb-2 text-[0.8125rem] text-slate-600 dark:text-slate-400">{meta}</p>}
        <div className="flex items-center gap-3.5">
          {Icon && (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.1rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.24)] sm:h-16 sm:w-16 dark:bg-blue-600">
              <Icon size={28} className="sm:h-8 sm:w-8" aria-hidden="true" />
            </span>
          )}
          <h1 className="text-[1.75rem] font-bold leading-[1.15] tracking-[-0.01em] text-slate-950 [text-wrap:balance] sm:text-[2rem] dark:text-slate-50">
            {title}
          </h1>
        </div>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
