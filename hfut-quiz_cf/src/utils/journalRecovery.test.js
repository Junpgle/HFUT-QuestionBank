import test from 'node:test';
import assert from 'node:assert/strict';
import {makeJournal, observeJournal, normalizeProgress} from './progressSync.js';
import {writeJournalWithRecovery} from './journalRecovery.js';

function fixture() {
  const failures = new Map();
  const start = {...makeJournal({}), userId: 1};
  const write = (before, next, {disk = start, fail = false, cloud, ack = []} = {}) =>
    writeJournalWithRecovery(failures, before, next, cloud ? 'remote' : 'local', cloud, ack, merge => {
      const result = merge(disk);
      if (fail) throw Error('写入失败');
      return result;
    });
  return {start, write, failures};
}

test('连续写入失败后补回两道题，撤销的收藏不复活，保留另一标签页的进度', async () => {
  const {start, write, failures} = fixture();
  const a = observeJournal(start, {brushedIds:['A'], favoriteIds:['A']});
  const b = observeJournal(a, {brushedIds:['A','B']});
  const c = observeJournal(b, {brushedIds:['A','B','C']});
  await assert.rejects(write(start, a, {fail:true}));
  await assert.rejects(write(a, b, {fail:true}));
  const disk = observeJournal(start, {brushedIds:['D']});
  const saved = await write(b, c, {disk});
  assert.deepEqual(saved.view.brushedIds, ['A','B','C','D']);
  assert.deepEqual(saved.view.favoriteIds, []);
  assert.equal(saved.pending.length, 5);
  assert.equal(failures.size, 0);
});

test('已确认的操作不会因本地写入失败而再次上传', async () => {
  const {start, write} = fixture();
  const disk = observeJournal(start, {brushedIds:['A']});
  const cloud = normalizeProgress({brushedIds:['A','B']});
  const synced = {...disk, pending:[], view:cloud, lastPull:10};
  await assert.rejects(write(disk, synced, {disk, cloud, ack:disk.pending.map(o=>o.id), fail:true}));
  const edited = observeJournal(synced, {...cloud, favoriteIds:['C']});
  const saved = await write(synced, edited, {disk});
  assert.deepEqual(saved.view.brushedIds, ['A','B']);
  assert.deepEqual(saved.pending.map(o=>o.key), ['C']);
});

test('另一账号独立写入，更晚的跨标签页拉取优先于失败快照', async () => {
  const {start, write, failures} = fixture();
  const cloud = normalizeProgress({wrongIds:['A']});
  const old = {...start, view:cloud, lastPull:10};
  await assert.rejects(write(start, old, {cloud, fail:true}));
  const other = {...start, userId:2};
  const separate = await write(other, observeJournal(other,{wrongIds:['Z']}), {disk:other});
  assert.deepEqual(separate.view.wrongIds,['Z']);
  assert.equal(failures.size,1);
  const disk = {...start, lastPull:20, view:normalizeProgress({wrongIds:['B']})};
  const result = await write(old, observeJournal(old,{...cloud, favoriteIds:['C']}), {disk});
  assert.deepEqual(result.view.wrongIds,['B']);
  assert.equal(result.lastPull,20);
});
