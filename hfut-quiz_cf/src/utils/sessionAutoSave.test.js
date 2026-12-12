import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduleSessionSave} from './sessionAutoSave.js';

function fixture(hidden = false) {
  const doc = Object.assign(new EventTarget(), {hidden});
  const win = new EventTarget();
  const timers = new Set();
  win.setTimeout = (fn, ms) => {
    assert.equal(ms, 500);
    timers.add(fn);
    return fn;
  };
  win.clearTimeout = fn => timers.delete(fn);
  const saved = [];
  const queue = id => scheduleSessionSave(() => saved.push(id), doc, win);
  const hide = () => {
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
  };
  const leave = () => win.dispatchEvent(new Event('pagehide'));
  return {doc, timers, saved, queue, hide, leave};
}

test('隐藏后紧接 pagehide 只保存一次，旧计时器失效', () => {
  const {queue, timers, saved, hide, leave} = fixture();
  queue(1);
  const [stale] = timers;
  hide();
  assert.deepEqual(saved, [1]);
  assert.equal(timers.size, 0);
  leave();
  stale();
  assert.deepEqual(saved, [1]);
});

test('切题只保存最新快照，重置后不恢复旧进度', () => {
  const {queue, saved, leave, hide} = fixture();
  queue(1)();
  queue(2);
  leave();
  queue(3)();
  hide();
  assert.deepEqual(saved, [2]);
});

test('前台保留延迟写入，已隐藏时直接保存', () => {
  const {queue, timers, saved, doc, hide} = fixture();
  queue(1);
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(saved, []);
  for (const fire of timers) fire();
  assert.deepEqual(saved, [1]);
  hide();
  queue(2);
  assert.deepEqual(saved, [1, 2]);
  assert.equal(timers.size, 0);
});
