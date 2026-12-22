import {canonicalHanziId,HANZI_RETIRED} from './hanziRevision.js';
import localforage from 'localforage';
import { safeGet, safeSet } from './storage.js';
import { getQuestionSubjectId } from './questionId.js';
import { normalizeQuizElapsedMs } from './quizSessionStats.js';

export const LEGACY_LAST_SESSION_KEY = 'app_lastSession';
export const LAST_SESSION_KEY_PREFIX = 'app_lastSession_';
export const VALID_SESSION_MODES = ['quiz', 'memorize', 'mistakes', 'favorites'];

export const getLastSessionKey = (subjectId) => (
  subjectId ? `${LAST_SESSION_KEY_PREFIX}${subjectId}` : ''
);

export const inferSessionSubjectId = (session) => {
  if (!session || typeof session !== 'object') return null;
  if (typeof session.subjectId === 'string' && session.subjectId.trim()) {
    return session.subjectId.trim();
  }
  if (Array.isArray(session.questionIds)) {
    const firstId = session.questionIds.find((id) => typeof id === 'string' && id.trim());
    if (firstId) return getQuestionSubjectId(firstId);
  }
  if (Array.isArray(session.questions)) {
    const firstWithId = session.questions.find((q) => q && q.id);
    if (firstWithId) return getQuestionSubjectId(firstWithId.id);
  }
  return null;
};

const extractSessionQuestionIds = (raw) => {
  if (Array.isArray(raw?.questionIds) && raw.questionIds.length > 0) {
    const ids = raw.questionIds.filter((id) => typeof id === 'string' && id.trim());
    return ids.length === raw.questionIds.length ? ids : null;
  }
  if (Array.isArray(raw?.questions) && raw.questions.length > 0) {
    const ids = raw.questions
      .map((q) => (typeof q === 'string' ? q : q?.id))
      .filter((id) => typeof id === 'string' && id.trim());
    return ids.length === raw.questions.length ? ids : null;
  }
  return null;
};

export const normalizeLastSession = (raw, expectedSubjectId = null) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!VALID_SESSION_MODES.includes(raw.mode)) return null;
  const rawIds = extractSessionQuestionIds(raw);
  if (!rawIds || rawIds.length === 0) return null;
  if (!Number.isInteger(raw.currentIndex) || raw.currentIndex < 0 || raw.currentIndex >= rawIds.length) {
    return null;
  }

  const inferred = inferSessionSubjectId(raw);
  if (expectedSubjectId) {
    if (raw.subjectId && raw.subjectId !== expectedSubjectId) return null;
    if (!raw.subjectId && inferred && inferred !== expectedSubjectId) return null;
  }

  const subjectId = expectedSubjectId || inferred;
  if (!subjectId || String(subjectId).startsWith('private-')) return null;

  let questionIds = rawIds;
  let currentIndex = raw.currentIndex;
  const remap = (values) => Object.fromEntries(Object.entries(values || {}).map(([id, value]) => [canonicalHanziId(id), value]));
  if (subjectId === 'cql-hanzi') {
    const target = canonicalHanziId(questionIds[currentIndex]);
    const seen = new Set();
    const before = questionIds
      .slice(0, currentIndex)
      .filter((id) => !HANZI_RETIRED.has(id))
      .map((id) => canonicalHanziId(id));
    questionIds = questionIds
      .filter((id) => !HANZI_RETIRED.has(id))
      .map((id) => canonicalHanziId(id))
      .filter((id) => !seen.has(id) && seen.add(id));
    if (!questionIds.length) return null;
    const found = questionIds.indexOf(target);
    currentIndex = found >= 0 ? found : Math.min(new Set(before).size, questionIds.length - 1);
  }
  return {
    subjectId,
    mode: raw.mode,
    questionIds,
    currentIndex,
    quizConfig: raw.quizConfig && typeof raw.quizConfig === 'object' && !Array.isArray(raw.quizConfig) ? raw.quizConfig : null,
    answerResults: raw.answerResults && typeof raw.answerResults === 'object' && !Array.isArray(raw.answerResults) ? (subjectId === 'cql-hanzi' ? remap(raw.answerResults) : raw.answerResults) : {},
    selectedByQuestion: raw.selectedByQuestion && typeof raw.selectedByQuestion === 'object' && !Array.isArray(raw.selectedByQuestion) ? (subjectId === 'cql-hanzi' ? remap(raw.selectedByQuestion) : raw.selectedByQuestion) : {},
    fillInputsByQuestion: raw.fillInputsByQuestion && typeof raw.fillInputsByQuestion === 'object' && !Array.isArray(raw.fillInputsByQuestion) ? (subjectId === 'cql-hanzi' ? remap(raw.fillInputsByQuestion) : raw.fillInputsByQuestion) : {},
    elapsedMs: normalizeQuizElapsedMs(raw.elapsedMs),
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
  };
};

export const resolveLastSessionQuestions = (session, questionBank) => {
  if (!session || typeof session !== 'object') return null;
  if (Array.isArray(session.questionIds) && session.questionIds.length > 0) {
    const map = new Map();
    for (const items of Object.values(questionBank || {})) {
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (item?.id) map.set(item.id, item);
      }
    }
    const isHanzi = session.subjectId === 'cql-hanzi';
    const questions = [];
    let resolvedIndex = -1;
    let keptBeforeTarget = 0;
    for (let i = 0; i < session.questionIds.length; i += 1) {
      const rawId = session.questionIds[i];
      const lookupId = isHanzi ? canonicalHanziId(rawId) : rawId;
      const question = map.get(lookupId);
      if (!question) continue;
      if (i === session.currentIndex) resolvedIndex = questions.length;
      if (i < session.currentIndex) keptBeforeTarget += 1;
      questions.push(question);
    }
    if (!questions.length) return null;
    const currentIndex = resolvedIndex >= 0
      ? resolvedIndex
      : Math.max(0, Math.min(keptBeforeTarget, questions.length - 1));
    return { questions, currentIndex };
  }
  if (Array.isArray(session.questions) && session.questions.length > 0) {
    const currentIndex = Number.isInteger(session.currentIndex)
      ? Math.max(0, Math.min(session.currentIndex, session.questions.length - 1))
      : 0;
    return { questions: session.questions, currentIndex };
  }
  return null;
};

export const shouldPersistSession = ({ mode, questions, questionIds, currentIndex, answerResults }) => {
  if (!VALID_SESSION_MODES.includes(mode)) return false;
  const ids = Array.isArray(questionIds) && questionIds.length > 0
    ? questionIds
    : (Array.isArray(questions) ? questions.map((q) => (typeof q === 'string' ? q : q?.id)) : null);
  if (!Array.isArray(ids) || ids.length === 0) return false;
  if (!Number.isInteger(currentIndex) || currentIndex < 0 || currentIndex >= ids.length) {
    return false;
  }

  const isLastQuestion = currentIndex === ids.length - 1;
  const results = answerResults && typeof answerResults === 'object' ? answerResults : {};
  const allAnswered =
    mode !== 'memorize' &&
    ids.every((id) => Boolean(id) && Object.prototype.hasOwnProperty.call(results, id));

  return !(isLastQuestion && allAnswered);
};

export const pruneInactiveSubjectSessions = (sessions, activeSubjectId = null) => {
  if (!sessions || typeof sessions !== 'object') return {};
  const keys = Object.keys(sessions);
  if (!keys.length) return sessions;
  if (!activeSubjectId) return {};
  if (keys.length === 1 && keys[0] === activeSubjectId) return sessions;
  return Object.prototype.hasOwnProperty.call(sessions, activeSubjectId)
    ? { [activeSubjectId]: sessions[activeSubjectId] }
    : {};
};

export const pruneInactiveSubjectSessionRefs = (loadedSubjects, mutatedSubjects, activeSubjectId = null) => {
  if (loadedSubjects instanceof Set) {
    for (const key of Array.from(loadedSubjects)) {
      if (key !== activeSubjectId) loadedSubjects.delete(key);
    }
  }
  if (mutatedSubjects instanceof Set) {
    for (const key of Array.from(mutatedSubjects)) {
      if (key !== activeSubjectId) mutatedSubjects.delete(key);
    }
  }
};

let globalClearChain = Promise.resolve();
const subjectChains = new Map();

const enqueueSubjectOp = (subjectId, task) => {
  const prev = subjectChains.get(subjectId) || Promise.resolve();
  const next = prev
    .catch(() => {})
    .then(() => globalClearChain.catch(() => {}))
    .then(() => task());
  subjectChains.set(subjectId, next);
  const cleanup = () => {
    if (subjectChains.get(subjectId) === next) {
      subjectChains.delete(subjectId);
    }
  };
  next.then(cleanup, cleanup);
  return next;
};

export const loadSubjectLastSession = async (subjectId) => {
  if (!subjectId) return null;
  if(String(subjectId).startsWith('private-')){await removeSubjectLastSession(subjectId);return null;}
  await globalClearChain.catch(() => {});
  await (subjectChains.get(subjectId) || Promise.resolve()).catch(() => {});
  const raw = await safeGet(getLastSessionKey(subjectId), null);
  return normalizeLastSession(raw, subjectId);
};

export const saveSubjectLastSession = async (subjectId, session) => {
  if (!subjectId) return null;
  const normalized = normalizeLastSession(session, subjectId);
  if (!normalized) {
    await removeSubjectLastSession(subjectId);
    return null;
  }
  await enqueueSubjectOp(subjectId, () => safeSet(getLastSessionKey(subjectId), normalized));
  return normalized;
};

export const removeSubjectLastSession = async (subjectId) => {
  if (!subjectId) return;
  const key = getLastSessionKey(subjectId);
  await enqueueSubjectOp(subjectId, async () => {
    await localforage.removeItem(key).catch(console.warn);
    try {
      localStorage.removeItem(key);
    } catch {
      // 忽略 localStorage 清理异常
    }
  });
};

export const migrateLegacyLastSession = async () => {
  const legacy = await safeGet(LEGACY_LAST_SESSION_KEY, null);
  if (!legacy) return null;

  const normalized = normalizeLastSession(legacy);
  let result = null;
  if (normalized) {
    const existing = await loadSubjectLastSession(normalized.subjectId);
    if (existing) {
      result = existing;
    } else {
      result = await saveSubjectLastSession(normalized.subjectId, normalized);
    }
  }

  await localforage.removeItem(LEGACY_LAST_SESSION_KEY).catch(console.warn);
  try {
    localStorage.removeItem(LEGACY_LAST_SESSION_KEY);
  } catch {
    // 忽略 localStorage 清理异常
  }
  return result;
};

export const clearAllLastSessions = (knownSubjectIds = []) => {
  const prevGlobal = globalClearChain;
  const pendingSubjectOps = Array.from(subjectChains.values()).map((p) => p.catch(() => {}));
  const nextGlobal = Promise.all([prevGlobal.catch(() => {}), ...pendingSubjectOps]).then(async () => {
    const keysToRemove = new Set([LEGACY_LAST_SESSION_KEY]);
    (Array.isArray(knownSubjectIds) ? knownSubjectIds : []).forEach((id) => {
      if (id) keysToRemove.add(getLastSessionKey(id));
    });

    try {
      const lfKeys = await localforage.keys();
      if (Array.isArray(lfKeys)) {
        lfKeys.forEach((k) => {
          if (k === LEGACY_LAST_SESSION_KEY || String(k).startsWith(LAST_SESSION_KEY_PREFIX)) {
            keysToRemove.add(k);
          }
        });
      }
    } catch (err) {
      console.warn('localforage.keys() 失败', err);
    }

    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k === LEGACY_LAST_SESSION_KEY || String(k).startsWith(LAST_SESSION_KEY_PREFIX)) {
          keysToRemove.add(k);
        }
      }
    } catch {
      // 忽略 localStorage 读取异常
    }

    await Promise.all(
      Array.from(keysToRemove).map((key) => localforage.removeItem(key).catch(console.warn))
    );
    try {
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    } catch {
      // 忽略 localStorage 清理异常
    }
  });

  globalClearChain = nextGlobal.catch(() => {});
  return nextGlobal;
};
