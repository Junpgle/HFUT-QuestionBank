import {useLayoutEffect} from 'react';
import {Check} from 'lucide-react';
import {useAnimatedNumber,useModalExit} from '../utils/studyMotion';
import {animateCompletionTimeline} from '../utils/animeMotion';

export function CompletionRing(){
  return <div data-anime-completion-ring className="qbank-completion-ring relative mx-auto mb-4 flex h-16 w-16 items-center justify-center text-emerald-600 dark:text-emerald-400" aria-hidden="true">
    <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full -rotate-90" fill="none">
      <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" opacity=".15"/>
      <circle cx="32" cy="32" r="28" pathLength="100" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="100" className="qbank-completion-stroke"/>
    </svg>
    <Check size={28} className="qbank-result-icon"/>
  </div>;
}

export function AnimatedMetric({label,value,suffix=''}){
  const display=useAnimatedNumber(value);
  return <div data-anime-completion-metric className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
    <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    <div className="mt-1 text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">
      <span aria-hidden="true">{display}{suffix}</span><span className="sr-only">{value}{suffix}</span>
    </div>
  </div>;
}

export function StudyCompletion({summary,onClose}){
  const {panelRef:ref,close}=useModalExit();
  useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog.open)dialog.showModal();
    const stop=animateCompletionTimeline(dialog);
    return ()=>{stop();if(dialog.open)dialog.close();};
  },[]);
  const answered=summary.correct+summary.wrong;
  return <dialog ref={ref} aria-labelledby="study-completion-title" onCancel={e=>{e.preventDefault();close(onClose);}} className="qbank-completion-dialog qbank-modal-panel m-auto w-full max-w-sm overflow-y-auto rounded-card border border-slate-200 bg-white p-6 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
    <CompletionRing/>
    <h2 id="study-completion-title" data-anime-completion-header className="text-xl font-bold text-slate-900 dark:text-slate-100">本组练习完成！</h2>
    <p data-anime-completion-header className="mt-2 text-sm text-slate-500 dark:text-slate-400">本组共 {summary.total} 题，继续保持学习节奏。</p>
    {!summary.memorize&&<div className="mt-5 grid grid-cols-3 gap-2">
      <AnimatedMetric label="已作答" value={answered}/>
      <AnimatedMetric label="答对" value={summary.correct}/>
      <AnimatedMetric label="正确率" value={answered?Math.round(summary.correct/answered*100):0} suffix="%"/>
    </div>}
    <button type="button" data-anime-completion-action autoFocus onClick={()=>close(onClose)} className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700">返回课程主页</button>
  </dialog>;
}
