import { ChevronLeft, ChevronRight } from 'lucide-react';
import {WideHandToggle} from './WideHandToggle';
import {createPortal} from 'react-dom';
import {MobileQuickAnswers} from './MobileQuickAnswers';
import {QuestionHistoryCard} from './QuestionHistoryCard';

export function QuizNavControls({
  currentIndex,
  total,
  isQuiz,
  onPrev,
  onNext,
  onMemorizeNext,
  questionType,
  isAnswered=false,
  canMaster=true,
  questionHistory=null,
  mobileFooter,optionCount,selectedIndices,onOptionClick,onToggleAll,onSubmit,
}) {
  const mobile=<div className="md:hidden flex flex-col bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 py-2 w-full">
      {isQuiz&&<MobileQuickAnswers questionType={questionType} optionCount={optionCount} selectedIndices={selectedIndices} collapsed={isAnswered} onOptionClick={onOptionClick} onToggleAll={onToggleAll} onSubmit={onSubmit}/>}
      <div className="flex items-center justify-center gap-2 w-full">
          <button
            onClick={onPrev}
            data-quiz-action
            aria-keyshortcuts="ArrowLeft"
            disabled={currentIndex === 0}
            className="flex-1 max-w-[160px] min-h-11 px-3 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 shadow-sm text-center inline-flex items-center justify-center gap-1 whitespace-nowrap border border-slate-200 dark:border-slate-700"
          >
            <ChevronLeft size={16} /> 上一题
          </button>
          <div className="text-sm text-slate-500 dark:text-slate-400 font-semibold w-16 text-center shrink-0">{currentIndex + 1}/{total}</div>
          <button
            onClick={isQuiz ? onNext : onMemorizeNext}
            data-quiz-action
            className="flex-1 max-w-[180px] min-h-11 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 shadow-md text-center inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            {isQuiz ? (currentIndex === total - 1 ? '完成' : '下一题') : '记住了'}
            <ChevronRight size={14} />
          </button>
        </div>
      </div>;
  return (
    <>
      {mobileFooter===undefined?<div className="md:hidden fixed bottom-0 left-0 right-0 z-40">{mobile}</div>:mobileFooter?createPortal(mobile,mobileFooter):null}
      <div data-wide-study-actions className="hidden md:flex flex-col gap-3 sticky md:top-24 self-start w-full">
        <QuestionHistoryCard questionHistory={questionHistory} />
        <div data-quiz-nav-pill className="flex flex-col gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-card shadow-card border border-slate-200/90 dark:border-slate-800 p-4 w-full">
          <div className="wide-quiz-hand-header flex w-full items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{isQuiz?'答题操作':'背题操作'}</span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold tabular-nums">{currentIndex + 1}/{total}</span>
              <WideHandToggle />
            </div>
          </div>
          <button
            onClick={onPrev}
            data-quiz-action
            aria-keyshortcuts="ArrowLeft"
            disabled={currentIndex === 0}
            className="w-full min-h-11 px-4 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition shadow-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap border border-slate-200 dark:border-slate-700"
          >
            <ChevronLeft size={16} /> 上一题
          </button>
          {isQuiz ? (
            <button
              onClick={onNext}
              data-quiz-action
              aria-keyshortcuts={isAnswered?'ArrowRight Space Enter':'ArrowRight'}
              className="w-full min-h-11 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition shadow-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {currentIndex === total - 1 ? '完成' : '下一题'}
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={onMemorizeNext}
              data-quiz-action
              aria-keyshortcuts="Space Enter"
              className="w-full min-h-11 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition shadow-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              记住了，下一题 <ChevronRight size={16} />
            </button>
          )}
        </div>
        <div className="w-full rounded-card border border-slate-200/90 bg-white/95 p-3.5 shadow-card backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 space-y-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <p className="font-semibold text-slate-600 dark:text-slate-300">键盘快捷键</p>
          <p>← / → 上一题 / 下一题</p>
          {!isQuiz?<p>Space / Enter 记住并继续</p>:isAnswered?<p>Space / Enter 下一题</p>:<>
            {questionType!=='fill'&&questionType!=='big'&&<p>1–8 / A–H 选择选项</p>}
            {questionType==='multiple'&&<p>0 / Q 全选 / 取消全选</p>}
            {questionType==='multiple'&&<p>Enter 确认提交</p>}
            {questionType==='fill'&&<p>H 提示一个字</p>}
            {questionType==='fill'&&<p>Enter 下一空 / 提交</p>}
            {questionType!=='big'&&<p>Space / F 忘记，查看答案</p>}
          </>}
          <p>S 收藏 / 取消收藏</p>
          {canMaster&&<p>M 标记 / 取消已掌握</p>}
          <p>Esc 返回学习主页</p>
        </div>
      </div>
    </>
  );
}
