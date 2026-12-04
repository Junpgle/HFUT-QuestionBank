// A second way to activate the existing answer handlers, never a second answer state.
export function MobileQuickAnswers({questionType,optionCount=0,selectedIndices=[],disabled=false,onOptionClick,onSubmit}){
  if(!['single','multiple','judgment'].includes(questionType)||!optionCount||!onOptionClick)return null;
  const multiple=questionType==='multiple';
  return <div data-testid="mobile-quick-answers" role="group" aria-label="快捷答题卡" className="md:hidden w-full min-w-0 space-y-1.5">
    <div className="flex items-center gap-2">
      <div className="grid flex-1 min-w-0 gap-1.5" style={{gridTemplateColumns:'repeat('+Math.min(optionCount,4)+', minmax(0, 1fr))'}}>
        {Array.from({length:optionCount},(_,i)=>{
          const letter=String.fromCharCode(65+i),selected=selectedIndices.includes(i);
          return <button key={i} type="button" data-quick-option={i} aria-label={'快捷选择 '+letter} aria-pressed={selected} disabled={disabled}
            onClick={()=>onOptionClick(i)}
            className={'min-h-11 rounded-xl border text-sm font-bold transition-colors disabled:opacity-50 '+(selected?'border-blue-500 bg-blue-600 text-white':'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200')}>
            {letter}
          </button>;
        })}
      </div>
      {multiple&&<button type="button" aria-label="快捷提交答案" disabled={disabled||!selectedIndices.length||!onSubmit} onClick={()=>onSubmit()}
        className="min-h-11 shrink-0 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white disabled:opacity-40">提交</button>}
    </div>
  </div>;
}
