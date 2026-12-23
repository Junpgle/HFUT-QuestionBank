import {Star} from 'lucide-react';
import {QuestionStatusButton} from './QuestionStatusButton';
import {triggerCelebrateBurst} from '../utils/animeMotion';

export function QuestionFavoriteButton({isFavorited,onToggleFavorite}){
  return (
    <QuestionStatusButton
      label={isFavorited ? '已收藏' : '收藏'}
      data-question-favorite
      onClick={event=>{
        if(!isFavorited){
          triggerCelebrateBurst(event.currentTarget,{count:6,radius:24,colors:['#f59e0b','#fbbf24','#fde047']});
        }
        onToggleFavorite?.(event);
      }}
      aria-pressed={!!isFavorited}
      aria-label={isFavorited ? '取消收藏此题' : '收藏此题'}
      aria-keyshortcuts="S"
      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all
        ${isFavorited
          ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-800/70 dark:text-amber-300 dark:hover:bg-amber-950/50'
          : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-amber-600 hover:border-amber-200 hover:bg-amber-50/60 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-400 dark:hover:text-amber-300 dark:hover:border-amber-800/60'}`}
    >
      <Star size={15} aria-hidden="true" className={isFavorited ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400' : ''} />
    </QuestionStatusButton>
  );
}
