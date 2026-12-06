import {LockKeyhole} from 'lucide-react';
export function PrivateBankUnlockGate({label,onUnlock}){
  return <button type="button" onClick={onUnlock} className="w-full space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-950">
    <div aria-hidden="true" className="grid gap-2 opacity-60">{[0,1,2].map(i=><div key={i} className="flex gap-1 rounded-lg bg-slate-200/60 p-2 dark:bg-slate-800">{[0,1,2,3,4,5].map(j=><span key={j} className={'h-3 rounded-sm '+((i+j)%3===0?'bg-slate-400/40':'bg-slate-300/70 dark:bg-slate-700')} style={{flex:1+(j%3)}}/>)}</div>)}</div>
    <span className="flex items-center justify-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-300"><LockKeyhole size={16}/>{label}</span>
    <span className="block text-xs text-slate-500">仅在固定试用范围内计算，不预加载锁定题目</span>
  </button>;
}
