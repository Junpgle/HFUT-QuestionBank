function formatShortTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function StatusBadge({ active, activeClass, label }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
        active
          ? activeClass
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      }`}
    >
      {label}
    </span>
  );
}

export function QuestionHistoryCard({
  questionHistory,
  className = '',
  testId = 'quiz-question-history',
}) {
  if (!questionHistory) return null;

  return (
    <section
      data-testid={testId}
      className={`w-full rounded-card border border-slate-200/90 bg-white/95 p-3.5 shadow-card backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 space-y-2.5 text-xs${className ? ` ${className}` : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-600 dark:text-slate-300">本题记录</span>
        {questionHistory.displayId && (
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all text-right">
            {questionHistory.displayId}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <StatusBadge
          active={questionHistory.brushed}
          activeClass="bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/70"
          label={questionHistory.brushed ? '已刷' : '未刷'}
        />
        <StatusBadge
          active={questionHistory.memorized}
          activeClass="bg-blue-50 text-blue-700 border border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900/70"
          label={questionHistory.memorized ? '已背' : '未背'}
        />
        {questionHistory.mastered && (
          <StatusBadge
            active
            activeClass="bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/70"
            label="已掌握"
          />
        )}
      </div>
      {questionHistory.attemptCount > 0 ? (
        <div className="space-y-1 text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
            <span>作答 {questionHistory.attemptCount} 次</span>
            <span className="text-emerald-600 dark:text-emerald-400">答对 {questionHistory.correctCount}</span>
            <span className={questionHistory.wrongCount > 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}>
              答错 {questionHistory.wrongCount}
            </span>
          </div>
          {questionHistory.latestAt && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              最近 {formatShortTimestamp(questionHistory.latestAt)}
            </p>
          )}
        </div>
      ) : (
        <p className="text-slate-500 dark:text-slate-400">暂无作答记录</p>
      )}
      {(questionHistory.mapping || questionHistory.oldDisplayIds?.length > 0) && (
        <div className="space-y-1 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400 break-words">
          {questionHistory.mapping && (
            <p>同题映射 · 智慧马院 {questionHistory.mapping.publicId} ↔ 融合版 {questionHistory.mapping.privateDisplayId}</p>
          )}
          {questionHistory.oldDisplayIds?.length > 0 && (
            <p>迁移前题号 {questionHistory.oldDisplayIds.join('、')}</p>
          )}
        </div>
      )}
    </section>
  );
}
