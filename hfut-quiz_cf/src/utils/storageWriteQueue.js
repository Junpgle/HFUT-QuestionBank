export function createStorageWriteQueue({ write, delayMs = 1200 }) {
  const pending = new Map();
  const versions = new Map();
  let timer = null;
  let chain = Promise.resolve();

  const bumpVersion = (key) => {
    const next = (versions.get(key) || 0) + 1;
    versions.set(key, next);
    return next;
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const flush = (immediate = false) => {
    clearTimer();
    if (!pending.size) return;
    const entries = Array.from(pending.entries());
    pending.clear();
    if (immediate) {
      for (const [key, { writer }] of entries) {
        bumpVersion(key);
        write(key, writer());
      }
      return;
    }
    for (const [key, { writer, version }] of entries) {
      chain = chain
        .catch(() => {})
        .then(() => {
          if (versions.get(key) !== version) return;
          return write(key, writer());
        });
    }
  };

  const cancel = (keys) => {
    if (!keys) {
      const allKeys = new Set([...pending.keys(), ...versions.keys()]);
      for (const key of allKeys) bumpVersion(key);
      pending.clear();
    } else {
      for (const key of keys) {
        pending.delete(key);
        bumpVersion(key);
      }
    }
    if (!pending.size) clearTimer();
  };

  const schedule = (key, writer) => {
    const version = bumpVersion(key);
    pending.set(key, { writer, version });
    if (timer !== null) return;
    timer = setTimeout(() => flush(false), delayMs);
  };

  return {
    schedule,
    flush,
    cancel,
    getPendingChain: () => chain,
  };
}
