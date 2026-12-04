import {useState} from 'react';
import {ArrowDownToLine,ArrowUpToLine} from 'lucide-react';

const key='qbank-mobile-question-position';
function readPosition(){
  try{return localStorage.getItem(key)==='bottom'?'bottom':'top';}catch{return 'top';}
}

// Shared across practice and learning, independently of the wide hand preference.
export function MobileQuestionPositionToggle(){
  const [position,setPosition]=useState(readPosition);
  const next=position==='top'?'bottom':'top';
  const label=next==='bottom'?'切换为底部答题布局':'切换为顶部答题布局';
  function toggle(event){
    const root=event.currentTarget.closest('[data-wide-study]');
    const scroll=root?.querySelector('[data-mobile-question-scroll]');
    if(scroll)scroll.scrollTop=0;
    setPosition(next);
    try{localStorage.setItem(key,next);}catch{/* The in-memory preference still works. */}
  }
  return <button type="button" data-mobile-question-position={position} aria-label={label} title={label}
    className="inline-flex md:hidden shrink-0 min-h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 px-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
    onClick={toggle}>
    {next==='bottom'?<ArrowDownToLine size={15} aria-hidden="true"/>:<ArrowUpToLine size={15} aria-hidden="true"/>}
    <span>{next==='bottom'?'靠下':'靠上'}</span>
  </button>;
}
