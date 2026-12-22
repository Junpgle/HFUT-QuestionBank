import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHUNK_AUTO_RELOAD_KEY,
  describeChunkFailure,
  isChunkLoadError,
  retryDynamicImport,
  shouldAutoReloadForChunkError,
} from './chunkRecovery.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

test('isChunkLoadError 识别常见动态导入与样式预加载失败', () => {
  assert.equal(
    isChunkLoadError(
      new TypeError(
        'Failed to fetch dynamically imported module: https://qbank.junpgle.me/assets/QuestionCompare-CJLBvXIP.js',
      ),
    ),
    true,
  );
  assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
  assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed.')), true);
  assert.equal(isChunkLoadError(new Error('Unable to preload CSS for /assets/app.css')), true);
  assert.equal(isChunkLoadError('error loading dynamically imported module'), true);
  assert.equal(isChunkLoadError(new Error('Cannot read properties of undefined')), false);
  assert.equal(isChunkLoadError(new Error('Network timeout')), false);
});

test('retryDynamicImport 在瞬时分块加载失败后重试成功且不触发重载', async () => {
  let attempts = 0;
  let reloaded = false;
  const sleeps = [];
  const result = await retryDynamicImport(
    async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new TypeError(
          'Failed to fetch dynamically imported module: https://qbank.junpgle.me/assets/QuestionCompare-CJLBvXIP.js',
        );
      }
      return { ok: true };
    },
    {
      retryDelayMs: 25,
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      reload: async () => {
        reloaded = true;
      },
    },
  );
  assert.deepEqual(result, { ok: true });
  assert.equal(attempts, 2);
  assert.deepEqual(sleeps, [25]);
  assert.equal(reloaded, false);
});

test('retryDynamicImport 对非分块错误不重试也不触发重载', async () => {
  let attempts = 0;
  let reloaded = false;
  const boom = new Error('render logic error');
  await assert.rejects(
    () =>
      retryDynamicImport(
        async () => {
          attempts += 1;
          throw boom;
        },
        {
          retries: 2,
          reload: async () => {
            reloaded = true;
          },
        },
      ),
    (err) => err === boom,
  );
  assert.equal(attempts, 1);
  assert.equal(reloaded, false);
});

test('retryDynamicImport 在重试耗尽后仅触发一次自动重载并受冷却时间限制', async () => {
  const storage = createMemoryStorage();
  const chunkError = new TypeError(
    'Failed to fetch dynamically imported module: https://qbank.junpgle.me/assets/QuestionCompare-CJLBvXIP.js',
  );
  let reloads = 0;
  let currentTime = 1_000_000;
  const sleeps = [];

  await assert.rejects(
    () =>
      retryDynamicImport(
        async () => {
          throw chunkError;
        },
        {
          retries: 1,
          retryDelayMs: 100,
          navigationGraceMs: 500,
          cooldownMs: 60_000,
          getStorage: () => storage,
          now: () => currentTime,
          sleep: async (ms) => {
            sleeps.push(ms);
          },
          reload: async () => {
            reloads += 1;
          },
        },
      ),
    (err) => err === chunkError,
  );
  assert.equal(reloads, 1);
  assert.equal(storage.getItem(CHUNK_AUTO_RELOAD_KEY), '1000000');
  assert.deepEqual(sleeps, [100, 500]);

  currentTime += 10_000;
  await assert.rejects(
    () =>
      retryDynamicImport(
        async () => {
          throw chunkError;
        },
        {
          retries: 1,
          retryDelayMs: 100,
          cooldownMs: 60_000,
          getStorage: () => storage,
          now: () => currentTime,
          sleep: async () => {},
          reload: async () => {
            reloads += 1;
          },
        },
      ),
    (err) => err === chunkError,
  );
  assert.equal(reloads, 1);
});

test('retryDynamicImport 在离线、安全模式或 autoReload=false 时跳过自动重载', async () => {
  const chunkError = new Error('Failed to fetch dynamically imported module');
  let reloads = 0;
  const run = (overrides) =>
    retryDynamicImport(
      async () => {
        throw chunkError;
      },
      {
        retries: 1,
        sleep: async () => {},
        getStorage: createMemoryStorage,
        reload: async () => {
          reloads += 1;
        },
        ...overrides,
      },
    );

  await assert.rejects(() => run({ isOnline: () => false }));
  await assert.rejects(() => run({ getPathname: () => '/safe.html' }));
  await assert.rejects(() => run({ getPathname: () => '/safe' }));
  await assert.rejects(() => run({ autoReload: false }));
  assert.equal(reloads, 0);
  assert.equal(
    shouldAutoReloadForChunkError({ storage: createMemoryStorage(), pathname: '/safe.html' }),
    false,
  );
});

test('retryDynamicImport 在 reload 拒绝时抛出原始分块错误', async () => {
  const chunkError = new Error('Failed to fetch dynamically imported module');
  await assert.rejects(
    () =>
      retryDynamicImport(
        async () => {
          throw chunkError;
        },
        {
          retries: 0,
          getStorage: createMemoryStorage,
          sleep: async () => {},
          reload: async () => {
            throw new Error('probe failed');
          },
        },
      ),
    (err) => err === chunkError,
  );
});

test('describeChunkFailure 识别动态 JS 模块 URL 并给出中文模块名、原因与解决步骤', () => {
  const info = describeChunkFailure(
    new TypeError(
      'Failed to fetch dynamically imported module: https://qbank.junpgle.me/assets/QuestionCompare-CJLBvXIP.js',
    ),
  );
  assert.equal(info.kind, 'module');
  assert.equal(info.moduleLabel, '题目对比模块');
  assert.equal(info.filename, 'QuestionCompare-CJLBvXIP.js');
  assert.ok(info.summary.includes('题目对比模块'));
  assert.ok(info.summary.includes('QuestionCompare-CJLBvXIP.js'));
  assert.ok(info.reasons.length > 0);
  assert.ok(info.steps.length > 0);
});

test('describeChunkFailure 识别 CSS 预加载失败', () => {
  const info = describeChunkFailure(new Error('Unable to preload CSS for /assets/index-Abc12345.css'));
  assert.equal(info.kind, 'css');
  assert.equal(info.filename, 'index-Abc12345.css');
  assert.ok(info.summary.includes('index-Abc12345.css'));
  assert.ok(info.reasons.length > 0);
  assert.ok(info.steps.length > 0);
});

test('describeChunkFailure 在离线状态提示先恢复网络', () => {
  const info = describeChunkFailure(
    new TypeError(
      'Failed to fetch dynamically imported module: https://qbank.junpgle.me/assets/QuestionCompare-CJLBvXIP.js',
    ),
    { online: false },
  );
  assert.equal(info.kind, 'offline');
  assert.ok(info.summary.includes('离线'));
  assert.ok(info.steps.some((step) => step.includes('恢复网络连接')));
});

test('describeChunkFailure 在缺少 URL 时不产生空括号', () => {
  const info = describeChunkFailure(new Error('Importing a module script failed.'));
  assert.equal(info.kind, 'module');
  assert.equal(info.filename, '');
  assert.equal(info.summary.includes('（）'), false);
  assert.equal(info.summary.includes('()'), false);
});
