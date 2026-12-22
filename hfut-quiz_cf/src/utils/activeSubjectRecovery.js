export const ACTIVE_SUBJECT_STORAGE_KEY = 'qbank_active_subject_v1';
const ACTIVE_SUBJECT_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeOwner(userId) {
  if (userId === null || userId === undefined || userId === '') return null;
  return String(userId);
}

function getDefaultStorage() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function clearActiveSubject(storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(ACTIVE_SUBJECT_STORAGE_KEY);
  } catch {
    // 隐私模式或存储受限时忽略清理失败
  }
}

export function saveActiveSubject(subjectId, userId = null, storage = getDefaultStorage(), now = Date.now()) {
  const normalizedSubject = typeof subjectId === 'string' ? subjectId.trim() : '';
  if (!normalizedSubject || normalizedSubject.startsWith('trial-')) {
    clearActiveSubject(storage);
    return;
  }
  if (!storage) return;
  try {
    storage.setItem(ACTIVE_SUBJECT_STORAGE_KEY, JSON.stringify({
      subjectId: normalizedSubject,
      userId: normalizeOwner(userId),
      updatedAt: Number.isFinite(now) ? now : Date.now(),
    }));
  } catch {
    // 配额已满或隐私模式受限时忽略写入失败
  }
}

export function readActiveSubject(userId = null, storage = getDefaultStorage(), now = Date.now()) {
  if (!storage) return null;
  let raw;
  try {
    raw = storage.getItem(ACTIVE_SUBJECT_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const subjectId = typeof parsed?.subjectId === 'string' ? parsed.subjectId.trim() : '';
    const updatedAt = Number(parsed?.updatedAt);
    const owner = normalizeOwner(parsed?.userId);
    const currentOwner = normalizeOwner(userId);
    if (!subjectId || subjectId.startsWith('trial-')) return null;
    if (owner !== currentOwner) return null;
    if (!Number.isFinite(updatedAt) || updatedAt <= 0 || now < updatedAt || now - updatedAt > ACTIVE_SUBJECT_TTL_MS) {
      return null;
    }
    return subjectId;
  } catch {
    return null;
  }
}
