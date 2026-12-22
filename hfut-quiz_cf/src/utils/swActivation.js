export const PENDING_SW_UPGRADE_KEY = 'qbank_pending_sw_upgrade_at';
export const SW_ROLLBACK_RELOAD_KEY = 'qbank_sw_rollback_reload_at';
export const PENDING_SW_UPGRADE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_RELOAD_COOLDOWN_MS = 60 * 1000;

export function markPendingSwUpgrade(storage, now = Date.now()) {
  try {
    storage?.setItem(PENDING_SW_UPGRADE_KEY, String(now));
  } catch {
    // 忽略隐私模式或受限存储写入异常
  }
}

export function clearPendingSwUpgrade(storage) {
  try {
    storage?.removeItem(PENDING_SW_UPGRADE_KEY);
  } catch {
    // 忽略隐私模式或受限存储删除异常
  }
}

export function hasPendingSwUpgrade(
  storage,
  now = Date.now(),
  ttlMs = PENDING_SW_UPGRADE_TTL_MS,
) {
  try {
    const raw = storage?.getItem(PENDING_SW_UPGRADE_KEY);
    if (raw === null || raw === undefined || raw === '') return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) {
      clearPendingSwUpgrade(storage);
      return false;
    }
    if (now - ts >= ttlMs || now < ts - 60_000) {
      clearPendingSwUpgrade(storage);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function shouldReloadAfterPendingUpgrade({
  storage,
  now = Date.now(),
  cooldownMs = DEFAULT_RELOAD_COOLDOWN_MS,
} = {}) {
  try {
    const raw = storage?.getItem(SW_ROLLBACK_RELOAD_KEY);
    if (raw !== null && raw !== undefined && raw !== '') {
      const last = Number(raw);
      if (Number.isFinite(last) && now - last < cooldownMs) return false;
    }
  } catch {
    // 忽略存储读取异常
  }

  try {
    storage?.setItem(SW_ROLLBACK_RELOAD_KEY, String(now));
  } catch {
    // 忽略存储写入异常
  }

  return true;
}

export async function activateWaitingOrInstallingWorker(
  registration,
  {
    onActivated,
    onNoUpdate,
    waitForUpdateFoundMs = 5000,
    timeoutMs = 60_000,
  } = {},
) {
  if (!registration) {
    onNoUpdate?.();
    return;
  }

  const promotedWorkers = new WeakSet();
  let settled = false;
  let noUpdateTimer = null;
  let overallTimer = null;

  const cleanup = () => {
    if (noUpdateTimer !== null) {
      clearTimeout(noUpdateTimer);
      noUpdateTimer = null;
    }
    if (overallTimer !== null) {
      clearTimeout(overallTimer);
      overallTimer = null;
    }
    registration.removeEventListener?.('updatefound', onUpdateFound);
  };

  const handleWorker = (worker) => {
    if (!worker || settled) return;
    if (noUpdateTimer !== null) {
      clearTimeout(noUpdateTimer);
      noUpdateTimer = null;
    }
    if (worker.state === 'activated') {
      settled = true;
      cleanup();
      onActivated?.();
      return;
    }
    if (worker.state === 'redundant') return;

    const checkState = () => {
      if (settled) {
        worker.removeEventListener?.('statechange', checkState);
        return;
      }
      if (worker.state === 'installed') {
        if (!promotedWorkers.has(worker)) {
          promotedWorkers.add(worker);
          worker.postMessage?.({ type: 'SKIP_WAITING' });
        }
        return;
      }
      if (worker.state === 'activated') {
        worker.removeEventListener?.('statechange', checkState);
        settled = true;
        cleanup();
        onActivated?.();
        return;
      }
      if (worker.state === 'redundant') {
        worker.removeEventListener?.('statechange', checkState);
      }
    };

    worker.addEventListener?.('statechange', checkState);
    checkState();
  };

  function onUpdateFound() {
    handleWorker(registration.installing || registration.waiting);
  }

  registration.addEventListener?.('updatefound', onUpdateFound);
  overallTimer = setTimeout(() => {
    if (!settled) {
      settled = true;
      cleanup();
    }
  }, timeoutMs);

  const initialCandidate = registration.waiting || registration.installing;
  if (initialCandidate) {
    handleWorker(initialCandidate);
    return;
  }

  await registration.update?.().catch(() => {});
  if (settled) return;

  const candidate = registration.waiting || registration.installing;
  if (candidate) {
    handleWorker(candidate);
  } else {
    noUpdateTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        onNoUpdate?.();
      }
    }, waitForUpdateFoundMs);
  }
}
