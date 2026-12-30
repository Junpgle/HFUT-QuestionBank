import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
if (!globalThis.window) {
  globalThis.window = {
    location: { hostname: 'localhost', hash: '#/' },
    dispatchEvent: () => {},
  };
}
if (!globalThis.localStorage) {
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

const { api } = await import('./api.js');

test('api.request 超时时抛出 REQUEST_TIMEOUT 与中文提示且 signal.reason 明确', async () => {
  const originalFetch = globalThis.fetch;
  let capturedSignal = null;
  globalThis.fetch = (_url, options) => {
    capturedSignal = options.signal;
    return new Promise((_, reject) => {
      options.signal.addEventListener('abort', () => {
        // 模拟部分浏览器仍以通用 AbortError 拒绝 fetch 的情况
        reject(new DOMException('The operation was aborted.', 'AbortError'));
      }, { once: true });
    });
  };
  try {
    await assert.rejects(
      api.request('/private-banks/bank-1/session', 'POST', { sessionId: 's1' }, { skipAuth: true, timeoutMs: 25 }),
      (err) => {
        assert.equal(err.code, 'REQUEST_TIMEOUT');
        assert.match(err.message, /请求超时/);
        assert.doesNotMatch(err.message, /signal is aborted without reason/);
        return true;
      }
    );
    assert.ok(capturedSignal?.aborted);
    assert.equal(capturedSignal?.reason?.code, 'REQUEST_TIMEOUT');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('api.request 在读取响应体阶段超时也抛出 REQUEST_TIMEOUT', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (_url, options) => Promise.resolve({
    ok: true,
    status: 200,
    text: () => new Promise((_, reject) => {
      options.signal.addEventListener('abort', () => {
        reject(options.signal.reason);
      }, { once: true });
    }),
  });
  try {
    await assert.rejects(
      api.request('/private-banks/bank-1/session', 'POST', { sessionId: 's2' }, { skipAuth: true, timeoutMs: 25 }),
      (err) => err.code === 'REQUEST_TIMEOUT' && /请求超时/.test(err.message)
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('api.getPrivateBankSession 使用 30 秒超时而非 6 秒', async () => {
  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  const delays = [];
  let fetchedUrl = '';
  let hasSignal = false;

  globalThis.setTimeout = (fn, delay, ...args) => {
    delays.push(delay);
    return originalSetTimeout(fn, delay, ...args);
  };
  globalThis.clearTimeout = (id) => originalClearTimeout(id);
  globalThis.fetch = (url, options) => {
    fetchedUrl = String(url);
    hasSignal = options.signal instanceof AbortSignal && !options.signal.aborted;
    return Promise.resolve({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ success: true, bank: { id: 'bank-1' } }),
    });
  };

  try {
    store.set('auth_token', 'tok-123');
    const result = await api.getPrivateBankSession('bank-1', { sessionId: 's3' });
    assert.equal(result.success, true);
    assert.match(fetchedUrl, /\/private-banks\/bank-1\/session$/);
    assert.equal(hasSignal, true);
    assert.ok(delays.includes(30000), `expected 30000ms timeout, got ${JSON.stringify(delays)}`);
  } finally {
    store.delete('auth_token');
    globalThis.fetch = originalFetch;
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});

test('api.getPrivateBanks 使用 6 秒超时并传递 AbortSignal', async () => {
  const originalFetch = globalThis.fetch;
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  const delays = [];
  let fetchedUrl = '';
  let hasSignal = false;

  globalThis.setTimeout = (fn, delay, ...args) => {
    delays.push(delay);
    return originalSetTimeout(fn, delay, ...args);
  };
  globalThis.clearTimeout = (id) => originalClearTimeout(id);
  globalThis.fetch = (url, options) => {
    fetchedUrl = String(url);
    hasSignal = options.signal instanceof AbortSignal && !options.signal.aborted;
    return Promise.resolve({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ success: true, banks: [] }),
    });
  };

  try {
    store.set('auth_token', 'tok-456');
    const result = await api.getPrivateBanks({ force: true });
    assert.deepEqual(result.banks, []);
    assert.match(fetchedUrl, /\/private-banks$/);
    assert.equal(hasSignal, true);
    assert.ok(delays.includes(6000), `expected 6000ms timeout, got ${JSON.stringify(delays)}`);
  } finally {
    store.delete('auth_token');
    globalThis.fetch = originalFetch;
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});

test('api.request 将 Cloudflare 1102 HTML 响应归一为 WORKER_RESOURCE_LIMIT 且不包含整页 HTML', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => Promise.resolve({
    ok: false,
    status: 503,
    text: async () => '<!DOCTYPE html><html><head><title>Worker exceeded resource limits | qbank.junpgle.dev | Cloudflare</title></head><body>Worker exceeded resource limits</body></html>',
  });
  try {
    await assert.rejects(
      api.request('/sync-all', 'POST', { heartbeat: true }, { skipAuth: true }),
      (err) => {
        assert.equal(err.status, 503);
        assert.equal(err.code, 'WORKER_RESOURCE_LIMIT');
        assert.equal(err.retryable, true);
        assert.match(err.message, /Cloudflare Worker 资源上限/);
        assert.doesNotMatch(err.message, /<!DOCTYPE/i);
        return true;
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
