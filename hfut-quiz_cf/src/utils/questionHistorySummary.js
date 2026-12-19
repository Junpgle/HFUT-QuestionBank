import { formatDisplayQuestionId } from './questionId.js';

/**
 * 汇总单道题的历史学习状态与作答记录，供答题操作区上方与移动端折叠详情展示。
 */
export const buildQuestionHistorySummary = ({
  question,
  brushedIds,
  memorizedIds,
  masteredIds,
  history,
  pair = null,
  oldIds = [],
} = {}) => {
  const questionId = question?.id;
  if (!questionId) return null;

  const normalizedOldIds = Array.isArray(oldIds) ? oldIds.filter(Boolean) : [];
  const relatedIds = new Set([questionId, ...normalizedOldIds]);
  const entries = Array.isArray(history) ? history : [];

  let attemptCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let latestAt = 0;

  for (const entry of entries) {
    if (!entry || entry.action !== 'answer' || !relatedIds.has(entry.questionId)) {
      continue;
    }
    attemptCount += 1;
    const outcome = entry.objectiveCorrect ?? entry.isCorrect;
    if (outcome === true) {
      correctCount += 1;
    } else if (outcome === false) {
      wrongCount += 1;
    }
    const parsedTime = Date.parse(entry.timestamp);
    if (Number.isFinite(parsedTime) && parsedTime > latestAt) {
      latestAt = parsedTime;
    }
  }

  return {
    questionId,
    displayId: formatDisplayQuestionId(questionId),
    brushed: Boolean(brushedIds?.has?.(questionId)),
    memorized: Boolean(memorizedIds?.has?.(questionId)),
    mastered: question.masteryEligible !== false && Boolean(masteredIds?.has?.(questionId)),
    attemptCount,
    correctCount,
    wrongCount,
    latestAt: latestAt > 0 ? latestAt : null,
    mapping: pair
      ? {
          publicId: pair.publicId,
          privateDisplayId: formatDisplayQuestionId(pair.privateId),
        }
      : null,
    oldDisplayIds: normalizedOldIds.map(formatDisplayQuestionId).filter(Boolean),
  };
};
