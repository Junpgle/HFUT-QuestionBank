import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import test from 'node:test';
import {
  chunk,
  classifyAssetResponse,
  findZoneForHost,
  verifyAndRepairAssets,
} from './verify-frontend-assets.mjs';

test('classifyAssetResponse 识别 HTML 回退与正确资源', () => {
  assert.equal(classifyAssetResponse(200, 'application/javascript', 'App-12345678.js').ok, true);
  assert.equal(classifyAssetResponse(200, 'text/css', 'index-12345678.css').ok, true);
  assert.equal(classifyAssetResponse(200, 'text/html; charset=utf-8', 'App-12345678.js').ok, false);
  assert.equal(classifyAssetResponse(200, 'application/javascript', 'index-12345678.css').ok, false);
  assert.equal(classifyAssetResponse(403, 'text/html', 'App-12345678.js').skipped, 'filtered');
  assert.equal(classifyAssetResponse(404, 'text/plain', 'App-12345678.js').ok, false);
});

test('findZoneForHost 选择最长匹配 Zone', () => {
  assert.equal(findZoneForHost('qbank.junpgle.dev', ['junpgle.dev', 'junpgle.me']), 'junpgle.dev');
  assert.equal(findZoneForHost('QBank.Junpgle.ME', ['junpgle.dev', 'junpgle.me']), 'junpgle.me');
  assert.equal(findZoneForHost('eviljunpgle.dev', ['junpgle.dev']), null);
});

test('chunk 按 30 个分批', () => {
  assert.deepEqual(chunk(Array.from({length: 65}, (_, i) => i), 30).map(list => list.length), [30, 30, 5]);
});

test('verifyAndRepairAssets 发现 HTML 回退后清理缓存并复检', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'qbank-assets-'));
  try {
    await mkdir(join(dir, 'assets'), {recursive: true});
    await writeFile(join(dir, 'assets', 'App-12345678.js'), 'console.log(1)');
    await writeFile(join(dir, 'assets', 'index-12345678.css'), 'body{}');
    let purged = false;
    const purgedUrls = [];
    const fetchImpl = async (url, options = {}) => {
      if (String(url).startsWith('https://api.cloudflare.com/client/v4/zones?name=')) {
        return new Response(JSON.stringify({success: true, result: [{id: 'zone-dev'}]}), {status: 200, headers: {'content-type': 'application/json'}});
      }
      if (String(url).includes('/purge_cache')) {
        const body = JSON.parse(options.body);
        purgedUrls.push(...body.files);
        purged = true;
        return new Response(JSON.stringify({success: true, result: {id: 'zone-dev'}}), {status: 200});
      }
      if (String(url).endsWith('/App-12345678.js')) {
        return new Response(purged ? 'console.log(1)' : '<!doctype html>', {
          status: 200,
          headers: {'content-type': purged ? 'application/javascript' : 'text/html; charset=utf-8'},
        });
      }
      if (String(url).endsWith('/index-12345678.css')) {
        return new Response('body{}', {status: 200, headers: {'content-type': 'text/css'}});
      }
      throw new Error(`unexpected fetch ${url}`);
    };
    const result = await verifyAndRepairAssets({
      distDir: dir,
      origins: ['https://qbank.junpgle.dev'],
      zones: ['junpgle.dev'],
      token: 'test-token',
      fetchImpl,
      pollAttempts: 2,
      pollDelayMs: 1,
      log: () => {},
    });
    assert.equal(result.bad.length, 1);
    assert.deepEqual(purgedUrls, ['https://qbank.junpgle.dev/assets/App-12345678.js']);
    assert.deepEqual(result.repaired, ['https://qbank.junpgle.dev/assets/App-12345678.js']);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

test('verifyAndRepairAssets 缺少清理凭据时显式失败', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'qbank-assets-'));
  try {
    await mkdir(join(dir, 'assets'), {recursive: true});
    await writeFile(join(dir, 'assets', 'App-12345678.js'), 'console.log(1)');
    const fetchImpl = async () => new Response('<!doctype html>', {status: 200, headers: {'content-type': 'text/html'}});
    await assert.rejects(
      () => verifyAndRepairAssets({distDir: dir, origins: ['https://qbank.junpgle.dev'], zones: ['junpgle.dev'], token: '', fetchImpl, sleep: async () => {}, log: () => {}}),
      /CLOUDFLARE_CACHE_PURGE_TOKEN/,
    );
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

async function withAssets(t) {
  const dir = await mkdtemp(join(tmpdir(), 'qbank-verify-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'assets', '404.html'), '<h1>404</h1>');
  await writeFile(join(dir, 'assets', 'index-12345678.js'), 'export {}');
  return {distDir: dir, origins: ['https://qbank.junpgle.dev'], sleep: async () => {}, log: () => {}};
}

test('排除 404 页面，部署切换期间短暂返回 HTML 后恢复无需清缓存', async t => {
  let calls = 0;
  const result = await verifyAndRepairAssets({
    ...await withAssets(t),
    fetchImpl: async url => {
      assert.equal(url, 'https://qbank.junpgle.dev/assets/index-12345678.js');
      return new Response('', {headers: {'content-type': ++calls < 3 ? 'text/html' : 'application/javascript'}});
    },
  });
  assert.equal(calls, 3);
  assert.equal(result.assets, 1);
  assert.deepEqual(result.repaired, []);
});

test('Zone 查询 HTTP 200 但结果空时提示凭据范围', async t => {
  const options = await withAssets(t);
  await assert.rejects(verifyAndRepairAssets({
    ...options, token: 'test-token',
    fetchImpl: async url => url.includes('/zones?')
      ? Response.json({success: true, result: []})
      : new Response('', {headers: {'content-type': 'text/html'}}),
  }), /未返回可见的 Zone junpgle.dev.*Zone Read/);
});

test('已知异常不能通过复检 403 消除', async t => {
  const options = await withAssets(t);
  let calls = 0;
  await assert.rejects(verifyAndRepairAssets({
    ...options,
    fetchImpl: async () => new Response('', {status: ++calls === 1 ? 200 : 403, headers: {'content-type': 'text/html'}}),
  }), /CLOUDFLARE_CACHE_PURGE_TOKEN/);
});
