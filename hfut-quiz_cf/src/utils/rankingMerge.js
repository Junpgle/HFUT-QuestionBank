import {getQuestionSubjectId,normalizeQuestionId} from './questionId.js';

export function publicRankingRows(rows,subjectId,limit){
  if(!Array.isArray(rows))return [];
  if(subjectId!=='innovation'){
    return rows.filter(item=>item&&getQuestionSubjectId(item.questionId)===subjectId).slice(0,limit);
  }
  // 创新创业题库的完全重复题仍保留在原题库中，历史统计可能分别落在旧题号与规范题号上。
  // 展示榜单时按规范题号合并计数，选项字母在完全重复题中一致，可直接累加。
  const merged=new Map();
  let changed=false;
  for(const item of rows){
    if(!item?.questionId)continue;
    const canonical=normalizeQuestionId(item.questionId);
    if(getQuestionSubjectId(canonical)!==subjectId)continue;
    const previous=merged.get(canonical);
    if(previous){
      changed=true;
      previous.errorCount=count(previous.errorCount)+count(item.errorCount);
      previous.totalAttempts=count(previous.totalAttempts)+count(item.totalAttempts);
      previous.errorRate=previous.totalAttempts>0?Math.round(previous.errorCount/previous.totalAttempts*100):0;
      mergeOptionStats(previous.optionStats,item.optionStats);
      continue;
    }
    const optionStats={};
    mergeOptionStats(optionStats,item.optionStats);
    merged.set(canonical,{
      ...item,
      questionId:canonical,
      errorCount:count(item.errorCount),
      totalAttempts:count(item.totalAttempts),
      ...(Object.keys(optionStats).length>0?{optionStats}:{})
    });
  }
  let result=[...merged.values()];
  if(changed){
    result.sort((a,b)=>b.errorCount-a.errorCount||(b.errorRate||0)-(a.errorRate||0)||b.totalAttempts-a.totalAttempts||a.questionId.localeCompare(b.questionId));
    result=result.map((row,index)=>({...row,rank:index+1}));
  }
  return Number.isFinite(Number(limit))?result.slice(0,Math.max(0,Number(limit))):result;
}

const count = value => Math.max(0, Math.floor(Number(value) || 0));
/**
 * Reconstruct global multiple-choice wrong/missed counts from the historical
 * wrong-answer combination keys stored in QuestionStats.option_stats.
 * Each key is one submitted option set (for example "AB"); each value is
 * the number of incorrect attempts with that exact selection.
 */
export function getMultipleOptionErrorStats(optionStats = {}, rawAnswer = [], optionCount = 0) {
  const size = Math.max(0, Math.min(26, Math.floor(Number(optionCount) || 0)));
  const correct = new Set((Array.isArray(rawAnswer) ? rawAnswer : [])
    .map(Number).filter(index => Number.isInteger(index) && index >= 0 && index < size));
  const wrongOptionCounts = {};
  const missedOptionCounts = {};
  for (const [key, rawCount] of Object.entries(optionStats || {})) {
    if (!/^[A-Z]{1,26}$/.test(key)) continue;
    const attempts = Math.max(0, Math.floor(Number(rawCount) || 0));
    if (!attempts) continue;
    const selected = new Set([...key].map(letter => letter.charCodeAt(0) - 65)
      .filter(index => index >= 0 && index < size));
    if (!selected.size) continue;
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


function mergeOptionStats(target, source, letterMap = null) {
  if (!source || typeof source !== 'object') return;
  for (const [rawKey, rawValue] of Object.entries(source)) {
    if (typeof rawKey !== 'string' || !/^[A-Z]{1,26}$/.test(rawKey)) continue;
    const val = count(rawValue);
    if (val <= 0) continue;
    const mapped = [...new Set([...rawKey].map(ch => letterMap ? letterMap[ch] : ch)
      .filter(dest => typeof dest === 'string' && /^[A-Z]$/.test(dest)))].sort().join('');
    if (!mapped) continue;
    target[mapped] = (target[mapped] || 0) + val;
  }
}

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
      mergeOptionStats(previous.optionStats, row.optionStats);
    } else {
      const optionStats = {};
      mergeOptionStats(optionStats, row.optionStats);
      sharedBySourceId.set(row.questionId, {
        ...row,
        errorCount: count(row.errorCount),
        totalAttempts: count(row.totalAttempts),
        optionStats
      });
    }
  }

  const put = (questionId, reference, row, extraErrorCount = 0, extraAttempts = 0, extraOptionStats = null, optionLetterMap = null) => {
    const errorCount = count(row?.errorCount) + count(extraErrorCount);
    const totalAttempts = count(row?.totalAttempts) + count(extraAttempts);
    const optionStats = {};
    mergeOptionStats(optionStats, row?.optionStats);
    if (extraOptionStats && optionLetterMap) {
      mergeOptionStats(optionStats, extraOptionStats, optionLetterMap);
    }
    combined.set(questionId, {
      questionId,
      ...(row?.questionTitle ? { questionTitle: row.questionTitle } : {}),
      category: reference?.category || row?.category || '习概',
      errorCount,
      totalAttempts,
      errorRate: totalAttempts > 0 ? Math.round(errorCount / totalAttempts * 100) : 0,
      ...(Object.keys(optionStats).length > 0 ? { optionStats } : {})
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
    candidates.push({
      sourceId: sourceQuestion.id,
      privateId: match.previousId,
      optionLetterMap: match.optionLetterMap && typeof match.optionLetterMap === 'object' ? match.optionLetterMap : null
    });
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
      sharedRow.totalAttempts,
      sharedRow.optionStats,
      candidate.optionLetterMap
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

function recordPersonalOptionStats(optionStats, entry, question) {
  const options = Array.isArray(question?.options) ? question.options : null;
  if (Array.isArray(entry?.wrongOptionTexts)) {
    if (!options?.length) return;
    const textToIndex = new Map();
    options.forEach((opt, idx) => {
      const normalized = String(opt ?? '').trim();
      if (normalized && !textToIndex.has(normalized)) textToIndex.set(normalized, idx);
    });
    const matchedLetters = new Set();
    for (const rawText of entry.wrongOptionTexts) {
      const idx = textToIndex.get(String(rawText ?? '').trim());
      if (Number.isInteger(idx) && idx >= 0 && idx < 26) {
        matchedLetters.add(String.fromCharCode(65 + idx));
      }
    }
    for (const letter of matchedLetters) {
      optionStats[letter] = (optionStats[letter] || 0) + 1;
    }
    return;
  }

  const rawAnswer = typeof entry?.userAnswer === 'string' ? entry.userAnswer.trim().toUpperCase() : '';
  if (!/^[A-H]+$/.test(rawAnswer)) return;
  const maxOptions = options ? options.length : 8;
  for (const ch of new Set(rawAnswer.split(''))) {
    const idx = ch.charCodeAt(0) - 65;
    if (idx >= 0 && idx < maxOptions) {
      optionStats[ch] = (optionStats[ch] || 0) + 1;
    }
  }
}

/**
 * 基于本地答题历史（及 wrongIds 兜底）实时生成个人易错榜。
 * 私有题库模式不将题干或选项统计放入主线程榜单项中，由视图层按需从 Worker 读取。
 */
export function buildPersonalWrongRanking({
  history = [],
  wrongIds = [],
  questions = [],
  isPrivate = false,
  defaultCategory = '未分类',
  limit = 50
} = {}) {
  const canonicalId = (id) => (isPrivate ? id : normalizeQuestionId(id));
  const questionMap = new Map();
  for (const q of questions || []) {
    if (q?.id) questionMap.set(canonicalId(q.id), q);
  }

  const statsMap = new Map();
  const seenIds = new Set();

  for (const h of history || []) {
    if (!h?.questionId || h.action !== 'answer') continue;
    if (h.id) {
      if (seenIds.has(h.id)) continue;
      seenIds.add(h.id);
    }
    const questionId = canonicalId(h.questionId);
    if (questionMap.size > 0 && !questionMap.has(questionId)) continue;

    const correct = h.objectiveCorrect ?? h.isCorrect;
    if (typeof correct !== 'boolean') continue;

    let entry = statsMap.get(questionId);
    if (!entry) {
      entry = { totalAttempts: 0, errorCount: 0, lastWrongAt: null, optionStats: {} };
      statsMap.set(questionId, entry);
    }

    entry.totalAttempts += 1;
    if (!correct) {
      entry.errorCount += 1;
      const ts = Date.parse(h.timestamp);
      if (Number.isFinite(ts)) {
        entry.lastWrongAt = entry.lastWrongAt === null ? ts : Math.max(entry.lastWrongAt, ts);
      }
      if (!isPrivate) {
        recordPersonalOptionStats(entry.optionStats, h, questionMap.get(questionId));
      }
    }
  }

  for (const rawQuestionId of wrongIds || []) {
    if (!rawQuestionId) continue;
    const questionId = canonicalId(rawQuestionId);
    if (questionMap.size > 0 && !questionMap.has(questionId)) continue;
    const entry = statsMap.get(questionId);
    if (!entry) {
      statsMap.set(questionId, { totalAttempts: 1, errorCount: 1, lastWrongAt: null, optionStats: {} });
    } else if (entry.errorCount === 0) {
      entry.errorCount = 1;
      entry.totalAttempts = Math.max(1, entry.totalAttempts);
    }
  }

  const safeLimit = Math.max(1, Math.min(100, Math.floor(Number(limit) || 50)));
  const rows = [];

  for (const [questionId, entry] of statsMap.entries()) {
    if (entry.errorCount <= 0) continue;
    const question = questionMap.get(questionId);
    const totalAttempts = entry.totalAttempts;
    const errorCount = entry.errorCount;
    const row = {
      questionId,
      ...(!isPrivate && question?.question ? { questionTitle: question.question } : {}),
      category: question?.category || defaultCategory,
      errorCount,
      totalAttempts,
      errorRate: totalAttempts > 0 ? Math.round((errorCount / totalAttempts) * 100) : 0,
      lastWrongAt: entry.lastWrongAt,
      ...(!isPrivate && Object.keys(entry.optionStats).length > 0 ? { optionStats: entry.optionStats } : {}),
      scope: 'personal'
    };
    rows.push(row);
  }

  return rows
    .sort((a, b) =>
      b.errorCount - a.errorCount ||
      b.errorRate - a.errorRate ||
      b.totalAttempts - a.totalAttempts ||
      (b.lastWrongAt ?? -1) - (a.lastWrongAt ?? -1) ||
      a.questionId.localeCompare(b.questionId)
    )
    .slice(0, safeLimit)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}
