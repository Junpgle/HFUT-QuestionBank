import {BookOpen} from 'lucide-react';

export function LoadingProgress({title,detail,progress,indeterminate=false}) {
  const value=Number.isFinite(progress)?Math.max(0,Math.min(100,progress)):null;
  const moving=indeterminate||value===null;
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-10 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      <section className="w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white/85 p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20" role="status" aria-live="polite">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
          <BookOpen size={24}/>
        </div>
        <h1 className="text-center text-lg font-bold">{title}</h1>
        <p className="mt-2 min-h-10 text-center text-sm leading-6 text-slate-500 dark:text-slate-400">{detail}</p>
        <div
          className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={moving?undefined:value}
          aria-valuetext={moving?'正在进行中':`${value}%`}
        >
          <div
            className={`h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 ${moving?'qbank-loading-sweep':'transition-[width] duration-300 ease-out'}`}
            style={moving?undefined:{width:`${value}%`}}
          />
        </div>
        <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500">
          <span>Qbank</span>
          <span>{moving?'请稍候':`${value}%`}</span>
        </div>
      </section>
    </main>
  );
}
