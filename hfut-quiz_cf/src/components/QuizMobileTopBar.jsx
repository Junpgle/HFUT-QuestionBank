import {FullscreenButton} from './FullscreenButton';
import {Button} from './ui/Button.jsx';
import {ICON_BUTTON} from './ui/styles.js';
import { RotateCcw } from 'lucide-react';

// 手机端顶栏：带文字的退出按钮 + 进度 + 全屏，三个控件都保持 40px 以上的点击高度。
export function QuizMobileTopBar({ currentIndex, total , onExit }) {
  return (
    <div className="md:hidden pl-2 pr-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center gap-2 shadow-sm z-10">
      <Button variant="ghost" onClick={onExit} aria-label="退出练习" title="退出练习 (Esc)" className="-ml-1 px-2.5 [@media(pointer:coarse)]:min-h-11">
        <RotateCcw size={18} aria-hidden="true" />
        退出
      </Button>
      <span className="text-sm font-bold text-slate-700 tabular-nums dark:text-slate-200">{currentIndex + 1}/{total}</span>
      <FullscreenButton className={ICON_BUTTON} size={18} />
    </div>
  );
}
