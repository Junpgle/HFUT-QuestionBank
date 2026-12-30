import {getQuestionStateKey} from './questionStateKey.js';
export const QUIZ_IDLE_MS = 60_000;

export function normalizeQuizElapsedMs(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.floor(num);
}

export function createQuizSessionClock(initialElapsedMs = 0, { idleMs = QUIZ_IDLE_MS } = {}) {
  let elapsedMs = normalizeQuizElapsedMs(initialElapsedMs);
  let startedAt = null;
  let active = false;
  let visible = true;
  let paused = false;
  let reviewing = false;
  let idle = false;
  let lastActivityAt = null;
  const listeners = new Set();

  const canRun = () => active && visible && !paused && !reviewing && !idle;

  const getState = () => ({
    active,
    visible,
    paused,
    reviewing,
    idle,
    running: canRun(),
  });

  let lastNotified = getState();

  const notify = (force = false) => {
    const next = getState();
    const changed = force
      || next.active !== lastNotified.active
      || next.visible !== lastNotified.visible
      || next.paused !== lastNotified.paused
      || next.reviewing !== lastNotified.reviewing
      || next.idle !== lastNotified.idle
      || next.running !== lastNotified.running;
    if (!changed) return;
    lastNotified = next;
    for (const listener of listeners) {
      listener(next);
    }
  };

  const sync = (now = Date.now(), forceNotify = false) => {
    if (startedAt != null && idleMs > 0 && lastActivityAt != null && now >= lastActivityAt + idleMs) {
      const idleAt = lastActivityAt + idleMs;
      elapsedMs += Math.max(0, idleAt - startedAt);
      startedAt = null;
      idle = true;
    }

    if (canRun()) {
      if (startedAt == null) {
        startedAt = now;
        if (lastActivityAt == null) lastActivityAt = now;
      }
    } else if (startedAt != null) {
      elapsedMs += Math.max(0, now - startedAt);
      startedAt = null;
    }

    notify(forceNotify);
  };

  const getElapsedMs = (now = Date.now()) => {
    if (startedAt == null) return elapsedMs;
    const effectiveNow = idleMs > 0 && lastActivityAt != null ? Math.min(now, lastActivityAt + idleMs) : now;
    return elapsedMs + Math.max(0, effectiveNow - startedAt);
  };

  return {
    reset(nextElapsedMs = 0, now = Date.now(), { reviewing: nextReviewing = false } = {}) {
      elapsedMs = normalizeQuizElapsedMs(nextElapsedMs);
      startedAt = null;
      paused = false;
      reviewing = Boolean(nextReviewing);
      idle = false;
      lastActivityAt = now;
      sync(now, true);
    },
    setActive(nextActive, now = Date.now()) {
      sync(now);
      const next = Boolean(nextActive);
      active = next;
      if (next) {
        lastActivityAt = now;
        idle = false;
      }
      sync(now);
    },
    setVisible(nextVisible, now = Date.now()) {
      sync(now);
      const next = Boolean(nextVisible);
      visible = next;
      if (next) {
        lastActivityAt = now;
        idle = false;
      }
      sync(now);
    },
    setPaused(nextPaused, now = Date.now()) {
      sync(now);
      const next = Boolean(nextPaused);
      paused = next;
      if (!next) {
        lastActivityAt = now;
        idle = false;
      }
      sync(now);
    },
    setReviewing(nextReviewing, now = Date.now()) {
      sync(now);
      const next = Boolean(nextReviewing);
      reviewing = next;
      if (!next) {
        lastActivityAt = now;
        idle = false;
      }
      sync(now);
    },
    togglePause(now = Date.now()) {
      this.setPaused(!paused, now);
      return paused;
    },
    recordActivity(now = Date.now()) {
      sync(now);
      lastActivityAt = now;
      idle = false;
      sync(now);
    },
    checkIdle(now = Date.now()) {
      sync(now);
      return idle;
    },
    isPaused() {
      return paused;
    },
    getState,
    getElapsedMs,
    subscribe(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function formatQuizDuration(totalSeconds) {
  const safeSeconds = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function computeQuizSessionStats(questions, answerResults) {
  const list = Array.isArray(questions) ? questions : [];
  const results = answerResults && typeof answerResults === 'object' ? answerResults : {};
  // 等价重复题共享一份作答结果，正确/错误与已答统计按等价组去重，避免一题作答重复计数。
  const seen = new Set();
  let correct = 0;
  let wrong = 0;
  for (const question of list) {
    if (question?.id == null) continue;
    const key = getQuestionStateKey(String(question.id));
    if (seen.has(key)) continue;
    seen.add(key);
    const status = results[key];
    if (status === 'correct') correct += 1;
    else if (status === 'wrong') wrong += 1;
  }
  const total = seen.size;
  const answered = correct + wrong;
  const remaining = Math.max(0, total - answered);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : null;
  return { total, correct, wrong, answered, remaining, accuracy };
}

export function formatAvgPace(elapsedSeconds, answeredCount) {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 || !Number.isFinite(answeredCount) || answeredCount <= 0) {
    return '—';
  }
  const avgSeconds = Math.round(elapsedSeconds / answeredCount);
  if (avgSeconds < 60) {
    return `${avgSeconds}秒/题`;
  }
  const minutes = Math.floor(avgSeconds / 60);
  const remSeconds = avgSeconds % 60;
  return `${minutes}分${String(remSeconds).padStart(2, '0')}秒/题`;
}
