import {FullscreenButton} from './FullscreenButton';
import {MobileQuestionPositionToggle} from './MobileQuestionPositionToggle';
import { RotateCcw } from 'lucide-react';

export function QuizMobileTopBar({ currentIndex, total , onExit }) {
  return (
    <div className="md:hidden p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center shadow-sm z-10">
      <button onClick={onExit} className="p-2 -ml-2 text-slate-600 dark:text-slate-300"><RotateCcw size={20} /></button>
      <span className="font-bold text-slate-700 dark:text-slate-200">{currentIndex + 1}/{total}</span>
      <div className="flex items-center gap-1">
        <MobileQuestionPositionToggle/>
        <FullscreenButton className="p-2 -mr-2 text-slate-600 dark:text-slate-300" size={20} />
      </div>
    </div>
  );
}
