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
}) {
  const gridRef=useMovingQuestionIndicator(currentIndex+':'+questions.length+':'+(questions[currentIndex]?.id??''));
  return (
    <div data-wide-study-sidebar className="hidden md:flex w-72 bg-white border-r border-slate-200 flex-col dark:bg-slate-900 dark:border-slate-800">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
        <Button variant="secondary" onClick={onExit} aria-label="退出练习" title="退出练习 (Esc)" className="px-3 [@media(pointer:coarse)]:min-h-11">
          <RotateCcw size={16} aria-hidden="true" />
          <span data-quiz-exit-label>退出练习</span>
        </Button>
        <FullscreenButton className={ICON_BUTTON} size={18} />
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div ref={gridRef} className="relative grid grid-cols-5 gap-2 qbank-question-grid">
          <span hidden aria-hidden="true" data-qbank-question-indicator className="qbank-question-indicator"/>
          {questions.map((q, i) => {
            let statusColor = 'bg-slate-50 text-slate-400 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-500 dark:hover:bg-slate-800';
            const qid = q.id;
            if (i === currentIndex) statusColor = 'bg-blue-600 text-white shadow-md';
            else if (answerResults[qid] === 'correct') statusColor = 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/40';
            else if (answerResults[qid] === 'wrong') statusColor = 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/40';

            return (
              <button key={i} aria-current={i===currentIndex?'true':undefined} onClick={() => onChangeQuestion(i)} className={`aspect-square rounded-lg text-sm font-bold flex items-center justify-center transition-all ${statusColor}`}>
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
