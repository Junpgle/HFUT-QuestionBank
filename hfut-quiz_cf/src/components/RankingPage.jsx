import { useRef } from 'react';
import { AlertCircle, AlertTriangle, ChevronRight, Layers, Trophy, RefreshCw, Users, ClipboardList } from 'lucide-react';
import { cn } from './ui/styles.js';
import { useLazyPrivateQuestion } from '../utils/useLazyPrivateQuestion.js';
import { blockPrivateQuestionCopy } from '../utils/privateQuestionCopy.js';
import { useAnimeStaggerEntrance } from '../utils/animeMotion.js';

// 私有题库只在题目卡片接近可视区域时从 Worker 读取当前展示题，避免整榜题干进入主线程。
function RankingRow({ item, index, onOpenQuestion, privateBankProvider, scrollRootRef }) {
  const { hostRef, question, error } = useLazyPrivateQuestion(
    privateBankProvider,
    privateBankProvider ? item.questionId : null,
    scrollRootRef,
    '240px 0px'
  );
  const questionTitle = privateBankProvider
    ? (question?.question || (error ? '题目读取失败，点击可重试' : '正在安全读取题目…'))
    : item.questionTitle;
  const category = privateBankProvider
    ? (question?.category || item.category || '私有题库')
    : item.category;

  return (
    <div
      ref={privateBankProvider ? hostRef : undefined}
      onCopy={privateBankProvider ? blockPrivateQuestionCopy : undefined}
      onContextMenu={privateBankProvider ? event => event.preventDefault() : undefined}
      onDragStart={privateBankProvider ? event => event.preventDefault() : undefined}
      className={privateBankProvider ? 'select-none' : undefined}
      style={privateBankProvider ? { WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } : undefined}
      aria-busy={privateBankProvider && !question && !error}
    >
      <button
        type="button"
        onClick={(event) => onOpenQuestion(item, event.currentTarget)}
        className="qb-press qbank-card-lift flex w-full gap-3 rounded-card border border-slate-200/90 bg-white p-4 text-left shadow-card hover:border-orange-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-700 md:p-5"
      >
        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold', ['bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300', 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'][index] || 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>
          {index < 3 ? <Trophy size={24} aria-hidden="true" /> : (index + 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-2 flex items-start justify-between gap-3">
            <span className="text-base font-semibold leading-snug text-slate-800 md:text-lg dark:text-slate-100">{questionTitle}</span>
            <span className="shrink-0 rounded-lg bg-red-100 px-2.5 py-1 text-sm font-bold text-red-700 dark:bg-red-950/40 dark:text-red-400">错{item.errorCount}次</span>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1"><Layers size={14} aria-hidden="true" /> {category}</span>
            <span className="inline-flex items-center gap-1"><AlertTriangle size={14} aria-hidden="true" /> 错误率 {item.errorRate}%</span>
            {item.totalAttempts != null && <span className="inline-flex items-center gap-1"><ClipboardList size={14} aria-hidden="true" /> 作答 {item.totalAttempts} 次</span>}
            {item.userCount != null && <span className="inline-flex items-center gap-1"><Users size={14} aria-hidden="true" /> 参与 {item.userCount} 人</span>}
          </span>
        </span>
        <ChevronRight size={20} className="shrink-0 self-center text-slate-400" aria-hidden="true" />
      </button>
    </div>
  );
}

// 标题、返回与刷新在全局导航栏里；这里只负责榜单列表。
export function RankingPage({
  wrongQuestionRanking,
  onOpenQuestion,
  loading = false,
  error = '',
  emptyMessage = '暂无数据。',
  privateBankProvider = null,
  scope = 'global',
  onScopeChange,
  globalLabel = '全站易错',
  personalCount,
  globalCount
}) {
  const scrollRootRef = useRef(null);
  const listRef = useAnimeStaggerEntrance([scope, wrongQuestionRanking.length], {
    selector: ':scope > div',
    y: 14,
    scale: 0.98,
    duration: 280,
    staggerMs: 28,
    maxItems: 12,
    ease: 'outQuart',
  });
  const tabs = [
    { id: 'global', label: globalLabel, count: globalCount },
    { id: 'personal', label: '个人易错', count: personalCount }
  ];

  return (
    <div ref={scrollRootRef} className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-[calc(var(--qbank-nav-offset)+1rem)] md:px-6 md:pb-6 md:pt-[calc(var(--qbank-nav-offset)+1.5rem)]">
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        {(onScopeChange || scope === 'personal') && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {onScopeChange && (
              <div
                role="tablist"
                aria-label="易错榜统计范围"
                className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-slate-900"
              >
                {tabs.map(tab => {
                  const active = scope === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => { if (!active) onScopeChange(tab.id); }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-sm',
                        active
                          ? 'bg-white text-orange-600 shadow-sm dark:bg-slate-800 dark:text-orange-400'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      )}
                    >
                      <span>{tab.label}</span>
                      {Number.isFinite(tab.count) && tab.count > 0 && (
                        <span className={cn(
                          'rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none font-bold',
                          active
                            ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        )}>
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            {scope === 'personal' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                优先基于本地答题记录统计（已登录同步时自动合并云端记录）
              </p>
            )}
          </div>
        )}
        {wrongQuestionRanking.length === 0 ? (
          <div className="rounded-card border border-slate-200/90 bg-white p-10 text-center shadow-card dark:border-slate-800 dark:bg-slate-900">
            {loading ? <RefreshCw size={32} className="mx-auto mb-3 animate-spin text-slate-400" aria-hidden="true" /> : <AlertCircle size={40} className="mx-auto mb-3 text-slate-400" aria-hidden="true" />}
            <p className="text-sm text-slate-600 dark:text-slate-400">{loading ? '正在加载易错榜…' : (error || emptyMessage)}</p>
          </div>
        ) : (
          <div ref={listRef} className="flex flex-col gap-3">
            {wrongQuestionRanking.map((item, index) => (
              <RankingRow
                key={item.questionId}
                item={item}
                index={index}
                onOpenQuestion={onOpenQuestion}
                privateBankProvider={privateBankProvider}
                scrollRootRef={scrollRootRef}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
