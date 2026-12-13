import {useLayoutEffect,useRef} from 'react';
import {useMovingQuestionIndicator} from '../utils/studyMotion';
import {FullscreenButton} from './FullscreenButton';
import {Button} from './ui/Button.jsx';
import {ICON_BUTTON} from './ui/styles.js';
import { RotateCcw } from 'lucide-react';

export function QuizSidebar({
  questions,
  currentIndex,
  answerResults,
  currentMode,
  isQuiz,
  onExit,
  onChangeQuestion,
  hideTopControls = false,
}) {
  const gridRef=useMovingQuestionIndicator(currentIndex+':'+questions.length+':'+(questions[currentIndex]?.id??''));
  const scrollRef=useRef(null);
  const activeQuestionId=questions[currentIndex]?.id;
  useLayoutEffect(()=>{
    const scroller=scrollRef.current;
    if(!scroller||!scroller.clientHeight)return;
    const frame=requestAnimationFrame(()=>{
      const active=scroller.querySelector('[data-qbank-question-index="'+currentIndex+'"]');
      if(!active)return;
      const viewport=scroller.getBoundingClientRect();
      const item=active.getBoundingClientRect();
      const margin=8;
      if(item.top>=viewport.top+margin&&item.bottom<=viewport.bottom-margin)return;
      const centeredTop=scroller.scrollTop+item.top-viewport.top-(scroller.clientHeight-item.height)/2;
      const maxTop=Math.max(0,scroller.scrollHeight-scroller.clientHeight);
      scroller.scrollTo({
        top:Math.max(0,Math.min(maxTop,centeredTop)),
        behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
      });
    });
    return ()=>cancelAnimationFrame(frame);
  },[currentIndex,questions.length,activeQuestionId]);
  return (
    <div data-wide-study-sidebar data-floating-sidebar className={`hidden md:flex md:ml-3 ${hideTopControls ? 'md:mt-[calc(var(--qbank-nav-offset)+0.75rem)] md:mb-3' : 'md:my-3'} w-72 shrink-0 flex-col overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white/95 shadow-card backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95`}>
      {hideTopControls ? (
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">答题卡</span>
          <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">{currentIndex + 1} / {questions.length}</span>
        </div>
      ) : (
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
          <Button variant="secondary" onClick={onExit} aria-label="退出练习" title="退出练习 (Esc)" className="px-3 [@media(pointer:coarse)]:min-h-11">
            <RotateCcw size={16} aria-hidden="true" />
            <span data-quiz-exit-label>退出练习</span>
          </Button>
          <FullscreenButton className={ICON_BUTTON} size={18} />
        </div>
      )}

      <div ref={scrollRef} data-testid="quiz-sidebar-scroll" className="flex-1 min-h-0 overflow-y-auto p-4">
        <div ref={gridRef} className="relative grid grid-cols-5 gap-2 qbank-question-grid">
          <span hidden aria-hidden="true" data-qbank-question-indicator className="qbank-question-indicator"/>
          {questions.map((q, i) => {
            let statusColor = 'bg-slate-50 text-slate-400 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-500 dark:hover:bg-slate-800';
            const qid = q.id;
            if (i === currentIndex) statusColor = 'bg-blue-600 text-white shadow-md';
            else if (answerResults[qid] === 'correct') statusColor = 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/40';
            else if (answerResults[qid] === 'wrong') statusColor = 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/40';

            return (
              <button key={i} data-qbank-question-index={i} aria-current={i===currentIndex?'true':undefined} onClick={() => onChangeQuestion(i)} className={`aspect-square rounded-lg text-sm font-bold flex items-center justify-center transition-all ${statusColor}`}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 text-xs text-center text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {currentMode === 'mistakes' ? '错题复习模式' : currentMode === 'favorites' ? '收藏夹模式' : (isQuiz ? '刷题模式' : '背题模式')}
      </div>
    </div>
  );
}
