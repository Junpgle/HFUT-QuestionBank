import {useModalExit} from '../utils/studyMotion';
import { CheckCircle, XCircle, X, Trophy, Zap, Star } from 'lucide-react';
import { Markdown } from './Markdown';
import { MemoryKeywordText } from './MemoryKeywordText';
import { getMultipleOptionErrorStats } from '../utils/rankingMerge.js';

export function QuestionDetailModal({ viewingRankQuestion, onClose, isFavorited, onToggleFavorite, isMastered, onToggleMastered }) {
  const {panelRef,backdropRef,close}=useModalExit(!!viewingRankQuestion);
  if (!viewingRankQuestion) return null;
  const { question, options, rawAnswer, explanation, rankInfo } = viewingRankQuestion;
  const isGlobalMultiple = viewingRankQuestion.type === 'multiple'
    && rankInfo?.scope !== 'personal'
    && !String(rankInfo?.questionId || viewingRankQuestion.id || '').startsWith('PRV-');
  const multipleOptionErrors = isGlobalMultiple
    ? getMultipleOptionErrorStats(rankInfo?.optionStats || {}, rawAnswer, options?.length || 0)
    : { wrongOptionCounts: {}, missedOptionCounts: {} };

  const typeBadgeClass =
    viewingRankQuestion.type === 'multiple'
      ? 'bg-purple-100 text-purple-700'
      : viewingRankQuestion.type === 'judgment'
        ? 'bg-orange-100 text-orange-700'
        : viewingRankQuestion.type === 'fill'
          ? 'bg-blue-100 text-blue-700'
          : viewingRankQuestion.type === 'big'
            ? 'bg-pink-100 text-pink-700'
            : 'bg-blue-100 text-blue-700';

  return (
    <div ref={backdropRef} style={{ viewTransitionName: 'modal-backdrop' }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 qbank-modal-backdrop" onClick={()=>close(onClose,{shared:true})}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="错题详情" style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 p-6 flex justify-between items-start z-10">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Trophy size={18} className="text-amber-500" />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{rankInfo?.scope === 'personal' ? '个人易错榜' : '错题排行榜'} #{rankInfo?.rank}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`text-xs px-2 py-1 rounded font-bold ${typeBadgeClass}`}>
                {viewingRankQuestion.type === 'multiple' ? '多选' : viewingRankQuestion.type === 'judgment' ? '判断' : viewingRankQuestion.type === 'fill' ? '填空' : viewingRankQuestion.type === 'big' ? '简答' : '单选'}
              </span>
              <span className="text-xs px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded">{viewingRankQuestion.category}</span>
              <span className="text-xs px-2 py-1 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 rounded font-bold">错误 {rankInfo.errorCount} 次 · 错误率 {rankInfo.errorRate}%</span>
            </div>
          </div>
          <div className="flex items-center gap-1 ml-4">
            {onToggleMastered && (
              <button
                type="button"
                onClick={onToggleMastered}
                aria-pressed={!!isMastered}
                aria-label={isMastered ? '取消标记已掌握' : '标记为已掌握'}
                title={isMastered ? '已掌握（点击取消）' : '标记为已掌握'}
                className={`p-2 rounded-full transition-colors ${isMastered ? 'bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-950/40 dark:text-green-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-green-600'}`}
              >
                <CheckCircle size={20} aria-hidden="true" />
              </button>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-pressed={!!isFavorited}
                aria-label={isFavorited ? '取消收藏此题' : '收藏此题'}
                className={`p-2 rounded-full transition-colors ${isFavorited ? 'bg-amber-50 text-amber-500 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-amber-500'}`}
              >
                <Star size={20} aria-hidden="true" className={isFavorited ? 'fill-amber-400 text-amber-500 dark:fill-amber-400 dark:text-amber-400' : ''} />
              </button>
            )}
            <button type="button" aria-label="关闭" onClick={()=>close(onClose,{shared:true})} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
              <X size={20} className="text-slate-400" />
            </button>
          </div>
        </div>
        <div className="p-6">
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6 leading-relaxed"><MemoryKeywordText text={question} keywords={viewingRankQuestion.memoryKeywords}/></h3>
          <div className="space-y-3 mb-6">
            {options.map((opt, i) => {
              const isCorrect = rawAnswer.includes(i);
              const optionLetter = String.fromCharCode(65 + i);
              const optionStats = rankInfo?.optionStats || {};
              const selectionCount = optionStats[optionLetter] || 0;
              const totalSelections = Object.values(optionStats).reduce((sum, count) => sum + count, 0);
              const selectionRate = totalSelections > 0 ? Math.round((selectionCount / totalSelections) * 100) : 0;
              const isFrequentlyWrong = !isCorrect && selectionCount > 0 && selectionRate >= 15;
              const wrongCount = multipleOptionErrors.wrongOptionCounts[optionLetter] || 0;
              const missedCount = multipleOptionErrors.missedOptionCounts[optionLetter] || 0;
              const showWrongCount = isGlobalMultiple && !isCorrect && wrongCount > 0;
              const showMissedCount = isGlobalMultiple && isCorrect && missedCount > 0;

              return (
                <div key={i} className={`p-4 rounded-xl border-2 text-sm flex gap-3 items-center transition-all ${isCorrect ? 'bg-green-50 dark:bg-green-950/20 border-green-300 dark:border-green-800/60 text-green-900 dark:text-green-200 shadow-sm' : (showWrongCount || isFrequentlyWrong) ? 'bg-red-50 dark:bg-red-950/20 border-red-300 dark:border-red-800/60 text-red-900 dark:text-red-200 shadow-sm' : 'bg-white dark:bg-slate-800/50 border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  <span className={`font-bold shrink-0 ${isCorrect ? 'text-green-700 dark:text-green-400' : (showWrongCount || isFrequentlyWrong) ? 'text-red-700 dark:text-red-400' : 'text-slate-400 dark:text-slate-500'}`}>{optionLetter}.</span>
                  <span className="flex-1 min-w-0"><MemoryKeywordText text={opt} keywords={isCorrect?viewingRankQuestion.memoryKeywords:undefined}/></span>
                  {isGlobalMultiple && showMissedCount && <span className="shrink-0 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">漏选 {missedCount} 次</span>}
                  {isGlobalMultiple && showWrongCount && <span className="shrink-0 rounded-lg bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800 dark:bg-red-900/40 dark:text-red-300">错选 {wrongCount} 次</span>}
                  {isCorrect && <div className="flex items-center gap-1 shrink-0"><CheckCircle size={18} className="text-green-600 dark:text-green-400" /><span className="text-xs font-bold text-green-700 dark:text-green-400">正确答案</span></div>}
                  {!isGlobalMultiple && isFrequentlyWrong && <div className="flex items-center gap-1 shrink-0"><XCircle size={18} className="text-red-600 dark:text-red-400" /><span className="text-xs font-bold text-red-700 dark:text-red-400">易错项 {selectionRate}%</span></div>}
                </div>
              );
            })}
          </div>
          <div className="bg-blue-50 dark:bg-blue-950/20 p-5 rounded-xl border border-blue-100 dark:border-blue-900/30">
            <div className="flex items-center gap-2 mb-3 text-blue-900 dark:text-blue-300 font-bold text-sm">
              <Zap size={18} className="text-blue-600 dark:text-blue-400" /> <span>答案解析</span>
            </div>
            <Markdown content={explanation} memoryKeywords={viewingRankQuestion.memoryKeywords} size="sm" className="text-blue-800 dark:text-blue-200 text-sm leading-relaxed" />

          </div>
        </div>
      </div>
    </div>
  );
}
