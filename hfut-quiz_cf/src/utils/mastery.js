export const DEFAULT_MASTER_THRESHOLD = 2;
export const MIN_MASTER_THRESHOLD = 1;
export const MAX_MASTER_THRESHOLD = 99;

// Source-answer conflicts in the Hanzi culture bank are excluded from mastery metrics.
export const NON_MASTERY_QUESTION_IDS = new Set([
  'CQL-HANZI-2',
  'CQL-HANZI-16',
  'CQL-HANZI-22',
  'CQL-HANZI-32',
  'CQL-HANZI-84',
  'CQL-HANZI-87',
  'CQL-HANZI-97',
  'CQL-HANZI-99',
  'CQL-HANZI-101',
  'CQL-HANZI-104',
  'CQL-HANZI-111',
  'CQL-HANZI-119',
  'CQL-HANZI-122',
  'CQL-HANZI-125',
  'CQL-HANZI-129',
  'CQL-HANZI-136',
  'CQL-HANZI-140',
  'CQL-HANZI-142',
  'CQL-HANZI-144',
  'CQL-HANZI-145',
  'CQL-HANZI-147',
  'CQL-HANZI-150',
  'CQL-HANZI-153',
  'CQL-HANZI-157',
  'CQL-HANZI-167',
  'CQL-HANZI-174',
  'CQL-HANZI-190',
  'CQL-HANZI-194',
  'CQL-HANZI-197',
  'CQL-HANZI-212',
  'CQL-HANZI-235',
  'CQL-HANZI-248',
  'CQL-HANZI-249',
  'CQL-HANZI-266',
]);
const MASTER_THRESHOLD_KEY = 'app_masterThreshold';
const AUTO_MASTER_NOTICE_KEY = 'app_autoMasterNotified';
const AUTO_UNMASTER_NOTICE_KEY = 'app_autoUnmasterNotified';

export function hasSeenAutoMasterNotice() {
  try {
    return localStorage.getItem(AUTO_MASTER_NOTICE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAutoMasterNoticeSeen() {
  try {
    localStorage.setItem(AUTO_MASTER_NOTICE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function clearAutoMasterNoticeSeen() {
  try {
    localStorage.removeItem(AUTO_MASTER_NOTICE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function hasSeenAutoUnmasterNotice() {
  try {
    return localStorage.getItem(AUTO_UNMASTER_NOTICE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAutoUnmasterNoticeSeen() {
  try {
    localStorage.setItem(AUTO_UNMASTER_NOTICE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function clearAutoUnmasterNoticeSeen() {
  try {
    localStorage.removeItem(AUTO_UNMASTER_NOTICE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function clampMasterThreshold(value) {
  const parsed = Number.parseInt(String(value ?? '').trim(), 10);
  if (!Number.isFinite(parsed) || parsed < MIN_MASTER_THRESHOLD) {
    return DEFAULT_MASTER_THRESHOLD;
  }
  return Math.min(MAX_MASTER_THRESHOLD, parsed);
}

export function loadMasterThreshold() {
  try {
    const raw = localStorage.getItem(MASTER_THRESHOLD_KEY);
    if (raw === null || raw === '') return DEFAULT_MASTER_THRESHOLD;
    return clampMasterThreshold(raw);
  } catch {
    return DEFAULT_MASTER_THRESHOLD;
  }
}

export function saveMasterThreshold(value) {
  const clamped = clampMasterThreshold(value);
  try {
    localStorage.setItem(MASTER_THRESHOLD_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
  return clamped;
}

export function normalizeCorrectStreaks(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!key) continue;
    const num = Number.parseInt(String(val), 10);
    if (Number.isFinite(num) && num > 0) {
      result[key] = num;
    }
  }
  return result;
}
