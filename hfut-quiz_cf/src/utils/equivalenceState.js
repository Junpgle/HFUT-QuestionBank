import {getQuestionEquivalentIds, getQuestionStateKey} from './questionStateKey.js';

const toList = (value) => {
  if (!value) return [];
  if (value instanceof Set) return [...value];
  if (Array.isArray(value)) return value;
  if (typeof value[Symbol.iterator] === 'function') return [...value];
  return [];
};

export const normalizeEquivalenceSet = (value) => {
  const out = new Set();
  for (const id of toList(value)) {
    if (typeof id !== 'string' || !id) continue;
    out.add(getQuestionStateKey(id));
  }
  return out;
};

// 等价组连击只保留一份：同组多个旧题号取最大值，绝不累加。
export const normalizeEquivalenceCorrectStreaks = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result = {};
  for (const [rawId, rawCount] of Object.entries(raw)) {
    if (!rawId) continue;
    const count = Number.parseInt(String(rawCount), 10);
    if (!Number.isFinite(count) || count <= 0) continue;
    const key = getQuestionStateKey(rawId);
    result[key] = Math.max(result[key] || 0, count);
  }
  return result;
};

// 按等价组汇总原始历史：保留原记录不删除，另给出最近一次作答、是否曾答错、末尾连续答对次数。
export const summarizeEquivalentHistory = (history = []) => {
  const entriesByGroup = new Map();
  for (const entry of Array.isArray(history) ? history : []) {
    if (!entry?.questionId || entry.action !== 'answer') continue;
    const outcome = entry.objectiveCorrect ?? entry.isCorrect;
    if (typeof outcome !== 'boolean') continue;
    const key = getQuestionStateKey(entry.questionId);
    const ts = Date.parse(entry.timestamp);
    const list = entriesByGroup.get(key) || [];
    list.push({entry, outcome, ts: Number.isFinite(ts) ? ts : 0});
    entriesByGroup.set(key, list);
  }
  const groups = new Map();
  for (const [key, rows] of entriesByGroup.entries()) {
    const sorted = [...rows].sort((a, b) => a.ts - b.ts);
    const latest = sorted[sorted.length - 1];
    let trailingCorrect = 0;
    for (let i = sorted.length - 1; i >= 0; i -= 1) {
      if (sorted[i].outcome !== true) break;
      trailingCorrect += 1;
    }
    groups.set(key, {
      key,
      attempts: sorted.length,
      everWrong: sorted.some((row) => row.outcome === false),
      latestIsCorrect: latest?.outcome === true,
      latestAt: latest?.ts || 0,
      trailingCorrect,
    });
  }
  return groups;
};

// 兼容旧记录加载、云同步与备份导入：
// - 所有状态字段统一归并到等价组 groupKey（只维护一份共享状态）；
// - 历史原始记录完整保留，不重写 questionId；
// - 同组多条历史以最近作答时间为准；仅对多成员等价组按历史回填 brushedIds/wrongIds/correctStreaks，
//   避免把普通题、跨库同题或非掌握型/修订答案题目已显式清除的 wrongIds 再次复活。
export function reconcileEquivalenceProgress(input = {}) {
  const brushedIds = normalizeEquivalenceSet(input.brushedIds);
  const memorizedIds = normalizeEquivalenceSet(input.memorizedIds);
  const masteredIds = normalizeEquivalenceSet(input.masteredIds);
  const wrongIds = normalizeEquivalenceSet(input.wrongIds);
  const favoriteIds = normalizeEquivalenceSet(input.favoriteIds);
  const correctStreaks = normalizeEquivalenceCorrectStreaks(input.correctStreaks);
  const history = Array.isArray(input.history) ? input.history : [];

  for (const id of masteredIds) wrongIds.delete(id);
  const groups = summarizeEquivalentHistory(history);
  for (const [key, summary] of groups.entries()) {
    if (getQuestionEquivalentIds(key).length <= 1) continue;
    brushedIds.add(key);
    if (masteredIds.has(key)) {
      wrongIds.delete(key);
      continue;
    }
    if (summary.everWrong) wrongIds.add(key);
    if (!summary.latestIsCorrect) delete correctStreaks[key];
    else if (!correctStreaks[key] && summary.trailingCorrect > 0) correctStreaks[key] = summary.trailingCorrect;
  }
  return {brushedIds, memorizedIds, masteredIds, wrongIds, favoriteIds, correctStreaks, history};
}
// 将已规范化的同步视图与历史派生状态对齐，确保 journal.view、云端响应与界面状态一致。
export const normalizeEquivalenceProgressView = (input = {}, correctStreaks = {}) => {
  const reconciled = reconcileEquivalenceProgress({ ...input, correctStreaks });
  const toArray = (value) => [...value].sort();
  return {
    view: {
      brushedIds: toArray(reconciled.brushedIds),
      memorizedIds: toArray(reconciled.memorizedIds),
      masteredIds: toArray(reconciled.masteredIds),
      wrongIds: toArray(reconciled.wrongIds),
      favoriteIds: toArray(reconciled.favoriteIds),
      history: reconciled.history,
    },
    correctStreaks: reconciled.correctStreaks,
  };
};
