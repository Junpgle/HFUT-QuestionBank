import {getQuestionSubjectId} from './questionId.js';

export function publicRankingRows(rows,subjectId,limit){
  return rows.filter(item=>item&&getQuestionSubjectId(item.questionId)===subjectId).slice(0,limit);
}

const count = value => Math.max(0, Math.floor(Number(value) || 0));

/**
 * Merge private-bank attempts with a compatible public-bank ranking.
 * Only one-to-one matches with unchanged answers are accepted. The returned
 * rows all use private question IDs so the private Worker remains the sole
 * source of question content.
 */
export function mergePrivateAndSharedRanking({
  privateRows = [],
  sharedRows = [],
  sourceQuestions = [],
  matches = [],
  questionReferences = new Map(),
  limit = 50
} = {}) {
  const references = questionReferences instanceof Map
    ? questionReferences
    : new Map(Object.entries(questionReferences || {}));
  const combined = new Map();
  const sharedBySourceId = new Map();

  for (const row of sharedRows) {
    if (!row?.questionId) continue;
    const previous = sharedBySourceId.get(row.questionId);
    if (previous) {
      previous.errorCount = count(previous.errorCount) + count(row.errorCount);
      previous.totalAttempts = count(previous.totalAttempts) + count(row.totalAttempts);
    } else {
      sharedBySourceId.set(row.questionId, {
        ...row,
        errorCount: count(row.errorCount),
        totalAttempts: count(row.totalAttempts)
      });
    }
  }

  const put = (questionId, reference, row, extraErrorCount = 0, extraAttempts = 0) => {
    const errorCount = count(row?.errorCount) + count(extraErrorCount);
    const totalAttempts = count(row?.totalAttempts) + count(extraAttempts);
    combined.set(questionId, {
      questionId,
      ...(row?.questionTitle ? { questionTitle: row.questionTitle } : {}),
      category: reference?.category || row?.category || '习概',
      errorCount,
      totalAttempts,
      errorRate: totalAttempts > 0 ? Math.round(errorCount / totalAttempts * 100) : 0
    });
  };

  for (const row of privateRows) {
    if (!row?.questionId) continue;
    const reference = references.get(row.questionId);
    if (references.size && !reference) continue;
    put(row.questionId, reference, row);
  }

  // A source question must map to exactly one private question and vice versa.
  // Answer corrections are excluded because their historical wrong-rate evidence
  // was recorded against a different answer key.
  const candidates = [];
  const sourceCounts = new Map();
  const privateCounts = new Map();
  for (let index = 0; index < sourceQuestions.length; index += 1) {
    const sourceQuestion = sourceQuestions[index];
    const match = matches[index];
    if (
      !sourceQuestion?.id ||
      match?.status !== 'matched' ||
      match.answerChanged !== false ||
      !match.previousId ||
      !references.has(match.previousId)
    ) continue;
    candidates.push({ sourceId: sourceQuestion.id, privateId: match.previousId });
    sourceCounts.set(sourceQuestion.id, (sourceCounts.get(sourceQuestion.id) || 0) + 1);
    privateCounts.set(match.previousId, (privateCounts.get(match.previousId) || 0) + 1);
  }

  for (const candidate of candidates) {
    if (sourceCounts.get(candidate.sourceId) !== 1 || privateCounts.get(candidate.privateId) !== 1) continue;
    const sharedRow = sharedBySourceId.get(candidate.sourceId);
    if (!sharedRow) continue;
    const reference = references.get(candidate.privateId);
    const current = combined.get(candidate.privateId);
    put(
      candidate.privateId,
      reference,
      current,
      sharedRow.errorCount,
      sharedRow.totalAttempts
    );
    const merged = combined.get(candidate.privateId);
    if (!merged.questionTitle && sharedRow.questionTitle) merged.questionTitle = sharedRow.questionTitle;
  }

  const safeLimit = Math.max(1, Math.min(100, Math.floor(Number(limit) || 50)));
  return [...combined.values()]
    .sort((a, b) =>
      b.errorCount - a.errorCount ||
      b.errorRate - a.errorRate ||
      b.totalAttempts - a.totalAttempts ||
      a.questionId.localeCompare(b.questionId)
    )
    .slice(0, safeLimit)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
