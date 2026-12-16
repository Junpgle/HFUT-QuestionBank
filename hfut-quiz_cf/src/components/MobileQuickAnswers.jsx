// A second way to activate the existing answer handlers, never a second answer state.
export function MobileQuickAnswers({questionType,optionCount=0,selectedIndices=[],disabled=false,collapsed=false,onOptionClick,onToggleAll,onSubmit}){
  if(!['single','multiple','judgment'].includes(questionType)||!optionCount||!onOptionClick)return null;
  const multiple=questionType==='multiple';
  const locked=disabled||collapsed;
  const allSelected=Array.from({length:optionCount},(_,i)=>i).every(i=>selectedIndices.includes(i));
  return <div className="md:hidden w-full min-w-0">
    <div data-testid="mobile-quick-answers" data-qbank-collapse={collapsed?'closed':'open'} aria-hidden={collapsed?true:undefined}>
      <div className="qbank-collapse-inner">
        <div role="group" aria-label="快捷答题卡" className="flex items-center gap-2 pb-2">
      <div className="grid flex-1 min-w-0 gap-1.5" style={{gridTemplateColumns:'repeat('+Math.min(optionCount,4)+', minmax(0, 1fr))'}}>
        {Array.from({length:optionCount},(_,i)=>{
          const letter=String.fromCharCode(65+i),selected=selectedIndices.includes(i);
          return <button key={i} type="button" data-quick-option={i} aria-label={'快捷选择 '+letter} aria-pressed={selected} disabled={locked}
            onClick={()=>onOptionClick(i)}
            className={'min-h-11 rounded-xl border text-sm font-bold transition-colors disabled:opacity-50 '+(selected?'border-blue-500 bg-blue-600 text-white':'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200')}>
            {letter}
          </button>;
        })}
      </div>
      {multiple&&onToggleAll&&<button type="button" aria-label={allSelected?'快捷取消全选':'快捷全选'} disabled={locked} onClick={onToggleAll}
        className="min-h-11 shrink-0 rounded-xl border border-slate-200 px-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200 disabled:opacity-40">{allSelected?'取消':'全选'}</button>}
      {multiple&&<button type="button" aria-label="快捷提交答案" disabled={locked||!selectedIndices.length||!onSubmit} onClick={()=>onSubmit()}
        className="min-h-11 shrink-0 rounded-xl bg-blue-600 px-3 text-xs font-bold text-white disabled:opacity-40">提交</button>}
        </div>
      </div>
    </div>
  </div>;
}
