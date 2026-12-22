import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PENDING_SW_UPGRADE_KEY,
  PENDING_SW_UPGRADE_TTL_MS,
  SW_ROLLBACK_RELOAD_KEY,
  activateWaitingOrInstallingWorker,
  clearPendingSwUpgrade,
  hasPendingSwUpgrade,
  markPendingSwUpgrade,
  shouldReloadAfterPendingUpgrade,
} from './swActivation.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

function createFakeTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent(type) {
      for (const fn of [...(listeners.get(type) || [])]) fn();
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
  };
}

function createFakeWorker(initialState) {
  const target = createFakeTarget();
  const messages = [];
  const worker = {
    state: initialState,
    messages,
    addEventListener: target.addEventListener,
    removeEventListener: target.removeEventListener,
    postMessage(msg) {
      messages.push(msg);
    },
    setState(next) {
      worker.state = next;
      target.dispatchEvent('statechange');
    },
  };
  return worker;
}

function createFakeRegistration({ waiting = null, installing = null, onUpdate } = {}) {
  const target = createFakeTarget();
  const registration = {
    waiting,
    installing,
    addEventListener: target.addEventListener,
    removeEventListener: target.removeEventListener,
    emitUpdateFound() {
      target.dispatchEvent('updatefound');
    },
    listenerCount: target.listenerCount,
    async update() {
      await onUpdate?.(registration);
    },
  };
  return registration;
}

test('pending SW 升级标记支持写入、读取、清除及过期自动清理', () => {
  const storage = createMemoryStorage();
  const start = 1_000_000;

  assert.equal(hasPendingSwUpgrade(storage, start), false);
  markPendingSwUpgrade(storage, start);
  assert.equal(storage.getItem(PENDING_SW_UPGRADE_KEY), String(start));
  assert.equal(hasPendingSwUpgrade(storage, start + 1000), true);

  assert.equal(hasPendingSwUpgrade(storage, start + PENDING_SW_UPGRADE_TTL_MS), false);
  assert.equal(storage.getItem(PENDING_SW_UPGRADE_KEY), null);

  markPendingSwUpgrade(storage, start);
  clearPendingSwUpgrade(storage);
  assert.equal(hasPendingSwUpgrade(storage, start), false);
});

test('shouldReloadAfterPendingUpgrade 冷却期内仅允许刷新一次', () => {
  const storage = createMemoryStorage();
  assert.equal(shouldReloadAfterPendingUpgrade({ storage, now: 10_000, cooldownMs: 60_000 }), true);
  assert.equal(storage.getItem(SW_ROLLBACK_RELOAD_KEY), '10000');
  assert.equal(shouldReloadAfterPendingUpgrade({ storage, now: 30_000, cooldownMs: 60_000 }), false);
  assert.equal(shouldReloadAfterPendingUpgrade({ storage, now: 70_000, cooldownMs: 60_000 }), true);
});

test('activateWaitingOrInstallingWorker 对已处于 installed 的 waiting worker 只发送一次 SKIP_WAITING 并触发 onActivated', async () => {
  const worker = createFakeWorker('installed');
  const registration = createFakeRegistration({ waiting: worker });
  let activated = 0;

  await activateWaitingOrInstallingWorker(registration, {
    onActivated: () => {
      activated += 1;
    },
    waitForUpdateFoundMs: 20,
    timeoutMs: 200,
  });

  assert.deepEqual(worker.messages, [{ type: 'SKIP_WAITING' }]);
  assert.equal(activated, 0);

  worker.setState('installed');
  assert.equal(worker.messages.length, 1);

  worker.setState('activated');
  assert.equal(activated, 1);
  assert.equal(registration.listenerCount('updatefound'), 0);
});

test('activateWaitingOrInstallingWorker 跟踪 installing -> installed -> activated 状态机', async () => {
  const worker = createFakeWorker('installing');
  const registration = createFakeRegistration({ installing: worker });
  let activated = 0;

  await activateWaitingOrInstallingWorker(registration, {
    onActivated: () => {
      activated += 1;
    },
    waitForUpdateFoundMs: 20,
    timeoutMs: 200,
  });

  assert.equal(worker.messages.length, 0);
  worker.setState('installed');
  assert.deepEqual(worker.messages, [{ type: 'SKIP_WAITING' }]);
  worker.setState('activating');
  assert.equal(activated, 0);
  worker.setState('activated');
  assert.equal(activated, 1);
  assert.equal(registration.listenerCount('updatefound'), 0);
});

test('activateWaitingOrInstallingWorker 能捕获 update() resolve 后才触发的 updatefound', async () => {
  const worker = createFakeWorker('installing');
  const registration = createFakeRegistration();
  let activated = 0;

  await activateWaitingOrInstallingWorker(registration, {
    onActivated: () => {
      activated += 1;
    },
    waitForUpdateFoundMs: 80,
    timeoutMs: 300,
  });

  setTimeout(() => {
    registration.installing = worker;
    registration.emitUpdateFound();
    worker.setState('installed');
    worker.setState('activated');
  }, 15);

  await new Promise((resolve) => setTimeout(resolve, 100));

  assert.deepEqual(worker.messages, [{ type: 'SKIP_WAITING' }]);
  assert.equal(activated, 1);
  assert.equal(registration.listenerCount('updatefound'), 0);
});

test('activateWaitingOrInstallingWorker 在无更新时于 waitForUpdateFoundMs 后回调 onNoUpdate 并移除监听', async () => {
  const registration = createFakeRegistration();
  let noUpdate = 0;

  await activateWaitingOrInstallingWorker(registration, {
    onNoUpdate: () => {
      noUpdate += 1;
    },
    waitForUpdateFoundMs: 25,
    timeoutMs: 200,
  });

  assert.equal(noUpdate, 0);
  assert.equal(registration.listenerCount('updatefound'), 1);

  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(noUpdate, 1);
  assert.equal(registration.listenerCount('updatefound'), 0);
});
