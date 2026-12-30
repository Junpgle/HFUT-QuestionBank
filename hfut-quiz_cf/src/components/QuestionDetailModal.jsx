import {useModalExit} from '../utils/studyMotion';
import { CheckCircle, X, Trophy, Zap, Star } from 'lucide-react';
import { Markdown } from './Markdown';
import { MemoryKeywordText } from './MemoryKeywordText';
import { getInnovationDuplicateReviewHint } from '../utils/innovationDuplicates.js';
// Keep option-stat derivation local to the modal: this lazy-loaded component
// must not depend on a separately transformed utility module during deployment.
function getMultipleOptionErrorStats(optionStats = {}, rawAnswer = [], optionCount = 0) {
  const size = Math.max(0, Math.min(26, Math.floor(Number(optionCount) || 0)));
  const correct = new Set((Array.isArray(rawAnswer) ? rawAnswer : [])
    .map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < size));
  const wrongOptionCounts = {};
  const missedOptionCounts = {};
  for (const [key, rawCount] of Object.entries(optionStats || {})) {
    if (!/^[A-Z]{1,26}$/.test(key)) continue;
    const attempts = Math.max(0, Math.floor(Number(rawCount) || 0));
    if (!attempts) continue;
    const selected = new Set([...key].map(ch => ch.charCodeAt(0) - 65)
      .filter(i => i >= 0 && i < size));
    for (const index of selected) {
      if (!correct.has(index)) {
        const letter = String.fromCharCode(65 + index);
        wrongOptionCounts[letter] = (wrongOptionCounts[letter] || 0) + attempts;
      }
    }
    for (const index of correct) {
      if (!selected.has(index)) {
        const letter = String.fromCharCode(65 + index);
        missedOptionCounts[letter] = (missedOptionCounts[letter] || 0) + attempts;
      }
    }
  }
  return { wrongOptionCounts, missedOptionCounts };
}

export function QuestionDetailModal({ viewingRankQuestion, onClose, isFavorited, onToggleFavorite, isMastered, onToggleMastered }) {
  const {panelRef,backdropRef,close}=useModalExit(!!viewingRankQuestion);
  if (!viewingRankQuestion) return null;
  const { question, options, rawAnswer, explanation, rankInfo } = viewingRankQuestion;
  const duplicateReviewHint = getInnovationDuplicateReviewHint(viewingRankQuestion.id);
  const globalOptionStats = viewingRankQuestion.type !== 'multiple' || rankInfo?.scope === 'personal'
    ? null
    : getMultipleOptionErrorStats(rankInfo?.optionStats || {}, rawAnswer, options?.length || 0);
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
          {duplicateReviewHint && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <span className="font-bold">近似重复题复核提示：</span>{duplicateReviewHint.note}。相关题号：{duplicateReviewHint.ids.join('、')}；当前未自动合并，请人工核对。
            </div>
          )}
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-6 leading-relaxed"><MemoryKeywordText text={question} keywords={viewingRankQuestion.memoryKeywords}/></h3>
          <div className="space-y-3 mb-6">
            {options.map((opt, i) => {
              const isCorrect = rawAnswer.includes(i);
              const optionLetter = String.fromCharCode(65 + i);
              const wrongCount = globalOptionStats?.wrongOptionCounts?.[optionLetter] || 0;
              const missedCount = globalOptionStats?.missedOptionCounts?.[optionLetter] || 0;
              const hasWrong = wrongCount > 0;
              const hasMissed = missedCount > 0;

              return (
                <div key={i} className={`p-4 rounded-xl border-2 text-sm flex flex-wrap gap-3 transition-all ${isCorrect ? 'bg-green-50 dark:bg-green-950/30 border-green-400 dark:border-green-700 text-green-950 dark:text-green-100 shadow-sm' : hasWrong ? 'bg-red-100 dark:bg-red-950/50 border-red-500 dark:border-red-600 text-red-950 dark:text-red-100 shadow-sm ring-1 ring-red-300 dark:ring-red-800' : hasMissed ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-500 dark:border-amber-600 text-amber-950 dark:text-amber-100 shadow-sm ring-1 ring-amber-300 dark:ring-amber-800' : 'bg-white dark:bg-slate-800/50 border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  <span className={`font-extrabold shrink-0 ${isCorrect ? 'text-green-800 dark:text-green-300' : hasWrong ? 'text-red-800 dark:text-red-300' : hasMissed ? 'text-amber-800 dark:text-amber-300' : 'text-slate-400 dark:text-slate-500'}`}>{optionLetter}.</span>
                  <span className="flex-1 min-w-[60%]"><MemoryKeywordText text={opt} keywords={isCorrect?viewingRankQuestion.memoryKeywords:undefined}/></span>
                  {isCorrect && <div className="flex items-center gap-1 shrink-0"><CheckCircle size={18} className="text-green-700 dark:text-green-300" /><span className="text-xs font-extrabold text-green-800 dark:text-green-300">正确答案</span></div>}
                  {globalOptionStats && (hasWrong || hasMissed) && <div className="ml-auto flex flex-wrap justify-end gap-2 shrink-0 text-xs font-extrabold">
                    {hasWrong && <span className="rounded-lg border border-red-400 bg-red-200 px-2.5 py-1.5 text-red-950 dark:border-red-700 dark:bg-red-900 dark:text-red-100">✕ 错选 {wrongCount} 次</span>}
                    {hasMissed && <span className="rounded-lg border border-amber-500 bg-amber-200 px-2.5 py-1.5 text-amber-950 dark:border-amber-700 dark:bg-amber-900 dark:text-amber-100">! 漏选 {missedCount} 次</span>}
                  </div>}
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
