import test from 'node:test';
import assert from 'node:assert/strict';
import { createStorageWriteQueue } from './storageWriteQueue.js';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('schedule coalesces rapid writes and persists only latest value', async () => {
  const calls = [];
  const queue = createStorageWriteQueue({
    delayMs: 15,
    write: async (key, value) => {
      calls.push([key, value]);
    },
  });

  queue.schedule('app_history', () => ['v1']);
  queue.schedule('app_history', () => ['v2']);
  queue.schedule('app_history', () => ['v3']);

  await delay(40);
  await queue.getPendingChain();

  assert.deepEqual(calls, [['app_history', ['v3']]]);
});

test('flush(true) bumps version so queued stale writes cannot overwrite latest flushed value', async () => {
  const calls = [];
  let releaseFirst;
  const firstStarted = new Promise((resolve) => {
    // 仅用于协调测试时序
    releaseFirst = resolve;
  });
  let unblockFirst;
  const firstGate = new Promise((resolve) => {
    unblockFirst = resolve;
  });

  const queue = createStorageWriteQueue({
    delayMs: 1000,
    write: async (key, value) => {
      calls.push([key, value]);
      if (key === 'k1' && value === 'old-1') {
        releaseFirst();
        await firstGate;
      }
    },
  });

  queue.schedule('k1', () => 'old-1');
  queue.schedule('k2', () => 'old-2');
  queue.flush(false);

  await firstStarted;

  // 在上一批串行写入未完成时，更新 k2 并立即刷盘（模拟切后台/pagehide）
  queue.schedule('k2', () => 'latest-2');
  queue.flush(true);

  unblockFirst();
  await queue.getPendingChain();

  assert.deepEqual(calls, [
    ['k1', 'old-1'],
    ['k2', 'latest-2'],
  ]);
});

test('cancel(keys) prevents already queued stale writes in the serial chain from running', async () => {
  const calls = [];
  let markFirstStarted;
  const firstStarted = new Promise((resolve) => {
    markFirstStarted = resolve;
  });
  let unblockFirst;
  const firstGate = new Promise((resolve) => {
    unblockFirst = resolve;
  });

  const queue = createStorageWriteQueue({
    delayMs: 1000,
    write: async (key, value) => {
      calls.push([key, value]);
      if (key === 'keep' && value === 'v1') {
        markFirstStarted();
        await firstGate;
      }
    },
  });

  queue.schedule('keep', () => 'v1');
  queue.schedule('app_history', () => ['stale']);
  queue.schedule('app_brushedIds', () => ['stale-id']);
  queue.flush(false);

  await firstStarted;

  // 模拟重置进度：取消尚在串行链中等待的旧写入
  queue.cancel(['app_history', 'app_brushedIds']);

  unblockFirst();
  await queue.getPendingChain();

  assert.deepEqual(calls, [['keep', 'v1']]);
});
