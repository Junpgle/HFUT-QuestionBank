import test from 'node:test';
import assert from 'node:assert/strict';
import {isNewerVersion, makeRefreshUrl, isAppCache, performForcedRefresh} from './appUpdate.js';

test('刷新地址保留原路径、参数及 hash 路由', () => {
  const url = makeRefreshUrl('https://example.test/?foo=1#/report', 123);
  assert.equal(url.searchParams.get('foo'), '1');
  assert.equal(url.searchParams.get('__qbank_refresh'), '123');
  assert.equal(url.hash, '#/report');
  assert.equal(isNewerVersion('5.9.0','5.8.0'), true);
});

test('仅删除本应用网络缓存，不触及其他应用缓存', () => {
  const scope='https://example.test/';
  assert.equal(isAppCache('workbox-precache-v2-'+scope,scope), true);
  assert.equal(isAppCache('workbox-precache-v2-'+scope+'other/',scope), false);
  assert.equal(isAppCache('github-raw-cache',scope), true);
  assert.equal(isAppCache('other-data',scope), false);
});

test('完整清理后才导航，网络或清理失败时不导航', async () => {
  const calls=[];
  const options={
    href:'https://example.test/#/',token:123,
    probe:async url=>{assert.ok(!url.includes('#'));calls.push('probe');},
    unregister:async()=>calls.push('unregister'),
    clearCaches:async()=>calls.push('clear'),
    invalidateBanks:async()=>calls.push('invalidate'),
    navigate:url=>{assert.ok(url.includes('__qbank_refresh=123'));calls.push('navigate');},
  };
  await performForcedRefresh(options);
  assert.deepEqual(calls,['probe','unregister','clear','invalidate','navigate']);
  calls.length=0;
  await assert.rejects(performForcedRefresh({...options,probe:async()=>{throw Error('offline');}}));
  assert.deepEqual(calls,[]);
  await assert.rejects(performForcedRefresh({...options,clearCaches:async()=>{throw Error('cache failure');}}));
  assert.deepEqual(calls,['probe','unregister']);
});
