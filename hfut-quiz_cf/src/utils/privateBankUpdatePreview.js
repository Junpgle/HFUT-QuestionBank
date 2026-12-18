import {
  normalizePrivateBankQuestionAliases,
  privateBankAnswerIdentity,
  reconcilePrivateBankChapters
} from './privateBankQuestionIdentity.js';

export const QUESTION_TYPE_LABELS = Object.freeze({
  single: '单选',
  multiple: '多选',
  judgment: '判断',
  fill: '填空',
  big: '简答'
});

export function questionTypeLabel(type) {
  return QUESTION_TYPE_LABELS[type] || (type ? String(type) : '未知题型');
}

export function formatQuestionAnswer(question) {
  if (!question || typeof question !== 'object') return '未提供答案';
  const type = String(question.type || '').trim();
  const options = Array.isArray(question.options) ? question.options : [];
  if (type === 'fill' || type === 'big') {
    const answer = String(options[0] ?? '').trim();
    return answer || '未提供答案';
  }
  const indices = Array.isArray(question.rawAnswer) ? question.rawAnswer : [];
  const parts = indices
    .map(rawIndex => {
      const index = Number(rawIndex);
      if (!Number.isInteger(index) || index < 0) return '';
      const optionText = String(options[index] ?? '').trim();
      if (type === 'judgment') {
        return optionText || (index === 0 ? '正确' : index === 1 ? '错误' : String(index + 1));
      }
      const letter = index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
      return optionText ? `${letter}. ${optionText}` : letter;
    })
    .filter(Boolean);
  return parts.length ? parts.join('；') : '未提供答案';
}

const normalizeSearchText = value => String(value ?? '').normalize('NFKC').trim().toLowerCase();
const normalizeSimilarityText = value =>
  String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');

/**
 * Compute character-bigram Dice similarity between two question stems in [0, 1].
 */
export function computeStemSimilarity(textA, textB) {
  const a = normalizeSimilarityText(textA);
  const b = normalizeSimilarityText(textB);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) {
    return a.includes(b) || b.includes(a) ? 0.5 : 0;
  }
  const bigrams = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const gram = a.slice(i, i + 2);
    bigrams.set(gram, (bigrams.get(gram) || 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const gram = b.slice(i, i + 2);
    const count = bigrams.get(gram) || 0;
    if (count > 0) {
      intersection += 1;
      bigrams.set(gram, count - 1);
    }
  }
  return Math.min(1, (2 * intersection) / ((a.length - 1) + (b.length - 1)));
}

/**
 * Detect whether pairing an old question to a new question should be flagged as an answer revision.
 */
export function detectManualAnswerChanged(oldQuestion, newQuestion) {
  if (!oldQuestion || !newQuestion) return false;
  if (String(oldQuestion.type || '').trim() !== String(newQuestion.type || '').trim()) {
    return true;
  }
  return privateBankAnswerIdentity(oldQuestion) !== privateBankAnswerIdentity(newQuestion);
}

/**
 * Filter incoming or unmatched-old preview items by keyword across question numbers,
 * IDs, chapters, types, stems, and options.
 */
export function filterUpdatePreviewItems(items, keyword) {
  const list = Array.isArray(items) ? items : [];
  const term = normalizeSearchText(keyword);
  if (!term) return list;
  return list.filter(item => {
    const haystacks = [
      item.number != null ? String(item.number) : '',
      item.number != null ? `第${item.number}题` : '',
      item.oldNumber != null ? String(item.oldNumber) : '',
      item.oldNumber != null ? `旧第${item.oldNumber}题` : '',
      item.previousId,
      item.nextId,
      item.oldId,
      ...(Array.isArray(item.mergedPreviousIds) ? item.mergedPreviousIds : []),
      item.category,
      item.type,
      questionTypeLabel(item.type),
      item.stem,
      ...(Array.isArray(item.options) ? item.options : [])
    ];
    return haystacks.some(value => value && normalizeSearchText(value).includes(term));
  });
}

/**
 * Apply user-selected manual pairings from unmatched old questions to 'new' incoming questions.
 */
export function applyManualUpdateMappings(baseMatches, oldSummary, manualMappings) {
  const matches = Array.isArray(baseMatches) ? baseMatches : [];
  const oldQuestions = Array.isArray(oldSummary?.questions) ? oldSummary.questions : [];
  const oldById = new Map(oldQuestions.map(q => [q?.id, q]).filter(([id]) => Boolean(id)));

  const autoClaimedOldIds = new Set();
  for (const match of matches) {
    if (match?.previousId) autoClaimedOldIds.add(match.previousId);
    for (const oldId of match?.mergedPreviousIds || []) {
      if (oldId) autoClaimedOldIds.add(oldId);
    }
  }

  const effectiveMatches = matches.map(match => ({
    ...match,
    mergedPreviousIds: Array.isArray(match?.mergedPreviousIds) ? [...match.mergedPreviousIds] : []
  }));

  const manualClaimedOldIds = new Set();
  const manualClaimedNewIndices = new Set();
  for (const mapping of Array.isArray(manualMappings) ? manualMappings : []) {
    const newIndex = Number(mapping?.newIndex);
    const oldId = String(mapping?.oldId || '');
    if (!Number.isInteger(newIndex) || newIndex < 0 || newIndex >= effectiveMatches.length) {
      throw new Error('人工指定迁移的新题索引无效');
    }
    if (effectiveMatches[newIndex]?.status !== 'new' || manualClaimedNewIndices.has(newIndex)) {
      throw new Error('该新增题目已被匹配或重复指定');
    }
    if (!oldId || !oldById.has(oldId)) {
      throw new Error('指定的旧题编号不存在');
    }
    if (autoClaimedOldIds.has(oldId) || manualClaimedOldIds.has(oldId)) {
      throw new Error('该旧题已参与迁移，不能重复指定');
    }
    manualClaimedOldIds.add(oldId);
    manualClaimedNewIndices.add(newIndex);
    const oldMeta = oldById.get(oldId);
    effectiveMatches[newIndex] = {
      previousId: oldId,
      mergedPreviousIds: [],
      status: 'matched',
      answerChanged: Boolean(mapping?.answerChanged),
      previousLectureId: Number(oldMeta.lectureId) || null,
      previousAnswerChangedAtVersion: Math.max(1, Number(oldMeta.answerChangedAtVersion) || 1),
      manual: true
    };
  }
  return effectiveMatches;
}

/**
 * Build the structured update preflight report consumed by the preview modal.
 * Unmatched old questions keep metadata only; their plaintext remains in the Worker
 * and is fetched lazily per visible row.
 */
export function buildPrivateBankUpdateReport({ oldSummary, questions, matches, chapterResult }) {
  const safeQuestions = Array.isArray(questions) ? questions : [];
  const safeMatches = Array.isArray(matches) ? matches : [];
  const chapterMappings = Array.isArray(chapterResult?.mapping) ? chapterResult.mapping : [];

  const matchedOldIds = new Set();
  for (const match of safeMatches) {
    if (match?.previousId) matchedOldIds.add(match.previousId);
    for (const oldId of match?.mergedPreviousIds || []) {
      if (oldId) matchedOldIds.add(oldId);
    }
  }

  const incomingRows = safeQuestions.map((question, index) => {
    const match = safeMatches[index] || {};
    const mergedPreviousIds = [
      ...new Set(
        (Array.isArray(match.mergedPreviousIds) ? match.mergedPreviousIds : [])
          .filter(id => id && id !== match.previousId)
      )
    ];
    return {
      incomingIndex: index,
      number: index + 1,
      previousId: match.previousId || null,
      mergedPreviousIds,
      nextId: question.id,
      status: match.status || 'new',
      answerChanged: Boolean(match.answerChanged),
      manual: Boolean(match.manual),
      ignoredDe: Boolean(match.ignoredDe),
      type: question.type || '',
      category: question.category || '',
      stem: question.question || '',
      options: Array.isArray(question.options) ? question.options : [],
      rawAnswer: Array.isArray(question.rawAnswer) ? question.rawAnswer : [],
      explanation: question.explanation || ''
    };
  });

  const oldQuestions = Array.isArray(oldSummary?.questions) ? oldSummary.questions : [];
  const unmatchedOldRows = oldQuestions
    .map((question, index) => ({
      oldNumber: index + 1,
      oldId: question?.id || '',
      type: question?.type || '',
      category: question?.category || '',
      lectureId: question?.lectureId ?? null
    }))
    .filter(item => item.oldId && !matchedOldIds.has(item.oldId));

  const blockingRows = incomingRows.filter(row => row.status === 'ambiguous' || row.status === 'unmatchable');
  const newQuestionRows = incomingRows.filter(row => row.status === 'new');
  const answerChangedRows = incomingRows.filter(row => row.status === 'matched' && row.answerChanged);
  const mergedDuplicateRows = incomingRows.filter(row => row.status === 'matched' && row.mergedPreviousIds.length > 0);
  const matchedSameAnswerRows = incomingRows.filter(row => row.status === 'matched' && !row.answerChanged);
  const manualMatchedRows = incomingRows.filter(row => row.manual);

  const ambiguousCount = incomingRows.filter(row => row.status === 'ambiguous').length;
  const unmatchableCount = incomingRows.filter(row => row.status === 'unmatchable').length;

  return {
    oldQuestionCount: Number(oldSummary?.questionCount) || oldQuestions.length,
    newQuestionCount: safeQuestions.length,
    matchedSameAnswer: matchedSameAnswerRows.length,
    matchedAnswerChanged: answerChangedRows.length,
    migratableCount: matchedSameAnswerRows.length + answerChangedRows.length,
    manualCount: manualMatchedRows.length,
    newQuestions: newQuestionRows.length,
    mergedDuplicateQuestions: incomingRows.reduce((total, row) => total + row.mergedPreviousIds.length, 0),
    ambiguousCount,
    unmatchableCount,
    removedQuestions: unmatchedOldRows.length,
    renamedChapters: chapterMappings.filter(chapter => chapter.renamed).length,
    newChapters: chapterMappings.filter(chapter => !chapter.reused).length,
    chapterMappings,
    incomingRows,
    blockingRows,
    unmatchedOldRows,
    newQuestionRows,
    answerChangedRows,
    mergedDuplicateRows,
    matchedSameAnswerRows,
    manualMatchedRows
  };
}

/**
 * Reconcile chapters, assign stable/fresh question IDs, flatten aliases, and produce both
 * the uploadable prepared payload and preview report without mutating basePrepared.
 */
export function buildPreparedPrivateBankUpdate({
  bankId,
  version,
  oldSummary,
  basePrepared,
  matches,
  createFreshId
}) {
  if (!Array.isArray(matches) || matches.length !== basePrepared?.payload?.questions?.length) {
    throw new Error('题目映射校验失败，已取消更新以保护用户学习进度');
  }
  const chapterResult = reconcilePrivateBankChapters(
    oldSummary.chapters,
    basePrepared.payload.lectures,
    basePrepared.payload.questions,
    matches
  );
  const existingIds = new Set(oldSummary.questionIds);
  const reservedIds = new Set([
    ...oldSummary.questionIds,
    ...(oldSummary.questionAliases || []).map(alias => alias.fromId)
  ]);
  const assignedIds = new Set();
  const claimedOldIds = new Set();
  const oldToNextId = new Map();

  const allocateFreshId = () => {
    if (typeof createFreshId === 'function') {
      const id = createFreshId({ bankId, reservedIds, assignedIds });
      if (!id || reservedIds.has(id) || assignedIds.has(id)) {
        throw new Error('无法生成新的题目编号，请稍后重试');
      }
      assignedIds.add(id);
      return id;
    }
    for (let attempt = 0; attempt < 20; attempt++) {
      const random = crypto.getRandomValues(new Uint32Array(2));
      const suffix = ((BigInt(random[0]) << 32n) | BigInt(random[1])).toString();
      const id = 'PRV-' + bankId + '-Q' + suffix;
      if (!reservedIds.has(id) && !assignedIds.has(id)) {
        assignedIds.add(id);
        return id;
      }
    }
    throw new Error('无法生成新的题目编号，请稍后重试');
  };

  const questions = chapterResult.questions.map((question, index) => {
    const match = matches[index];
    const previousId = match.previousId;
    const mergedPreviousIds = [...new Set((match.mergedPreviousIds || []).filter(id => id && id !== previousId))];
    if (previousId && (!existingIds.has(previousId) || assignedIds.has(previousId))) {
      throw new Error('题目映射出现重复或不存在的旧编号，已取消更新');
    }
    const id = previousId ? (assignedIds.add(previousId), previousId) : allocateFreshId();
    const representedOldIds = previousId ? [previousId, ...mergedPreviousIds] : [];
    for (const oldId of representedOldIds) {
      if (!existingIds.has(oldId) || claimedOldIds.has(oldId)) {
        throw new Error('重复题目合并映射出现重复或不存在的旧编号，已取消更新');
      }
      claimedOldIds.add(oldId);
      oldToNextId.set(oldId, id);
    }
    const answerChangedAtVersion = previousId
      ? (match.answerChanged ? version : Math.max(1, Number(match.previousAnswerChangedAtVersion) || 1))
      : version;
    return { ...question, id, answerChangedAtVersion };
  });

  if (new Set(questions.map(question => question.id)).size !== questions.length) {
    throw new Error('题目编号出现冲突，已取消更新');
  }

  // Carry forward old aliases and flatten them directly onto the surviving IDs.
  const aliasMap = new Map();
  for (const alias of oldSummary.questionAliases || []) {
    const nextTarget = oldToNextId.get(alias.toId) || (assignedIds.has(alias.toId) ? alias.toId : null);
    if (nextTarget && alias.fromId !== nextTarget && !assignedIds.has(alias.fromId)) {
      aliasMap.set(alias.fromId, nextTarget);
    }
  }
  for (const [oldId, nextId] of oldToNextId) {
    if (oldId !== nextId && !assignedIds.has(oldId)) {
      aliasMap.set(oldId, nextId);
    }
  }
  const questionAliases = normalizePrivateBankQuestionAliases(
    [...aliasMap].map(([fromId, toId]) => ({ fromId, toId })),
    bankId,
    questions.map(question => question.id)
  );

  const prepared = {
    ...basePrepared,
    metadata: { ...basePrepared.metadata },
    payload: {
      ...basePrepared.payload,
      lectures: chapterResult.lectures,
      questions,
      questionAliases
    }
  };

  const report = buildPrivateBankUpdateReport({
    oldSummary,
    questions,
    matches,
    chapterResult
  });

  return { prepared, report, chapterResult };
}
