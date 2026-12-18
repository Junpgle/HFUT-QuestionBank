import test from 'node:test';
import assert from 'node:assert/strict';
import { runSharedElementTransition } from './studyMotion.js';

function createMockElement(initialName = '') {
  return {
    dataset: {},
    style: { viewTransitionName: initialName },
  };
}

function withDomEnv(fn) {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  return async () => {
    try {
      await fn();
    } finally {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    }
  };
}

test('runSharedElementTransition falls back cleanly when startViewTransition is unavailable', withDomEnv(async () => {
  globalThis.window = { matchMedia: () => ({ matches: false }) };
  globalThis.document = {
    documentElement: { classList: { add() {}, remove() {} } },
    contains: () => true,
  };
  let updated = false;
  const fromEl = createMockElement('card-1');
  const result = runSharedElementTransition({
    fromEl,
    toSelector: '[data-target]',
    name: 'modal',
    update: () => { updated = true; },
  });
  assert.equal(result, null);
  assert.equal(updated, true);
  assert.equal(fromEl.style.viewTransitionName, 'card-1');
}));

test('runSharedElementTransition skips animation when prefers-reduced-motion is enabled', withDomEnv(async () => {
  let called = false;
  globalThis.window = { matchMedia: () => ({ matches: true }) };
  globalThis.document = {
    documentElement: { classList: { add() {}, remove() {} } },
    contains: () => true,
    startViewTransition: () => { called = true; },
  };
  let updated = false;
  const fromEl = createMockElement('card-2');
  const result = runSharedElementTransition({
    fromEl,
    toSelector: '[data-target]',
    name: 'modal',
    update: () => { updated = true; },
  });
  assert.equal(result, null);
  assert.equal(called, false);
  assert.equal(updated, true);
  assert.equal(fromEl.style.viewTransitionName, 'card-2');
}));

test('runSharedElementTransition swaps and restores viewTransitionName and root classes', withDomEnv(async () => {
  const classes = new Set();
  const fromEl = createMockElement('card-foo');
  const toEl = createMockElement('');
  const phases = [];
  let resolveFinished;
  const finished = new Promise(resolve => { resolveFinished = resolve; });

  globalThis.window = { matchMedia: () => ({ matches: false }) };
  globalThis.document = {
    documentElement: {
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
      },
    },
    contains: el => el === fromEl,
    querySelector: sel => (sel === '[data-target]' ? toEl : null),
    startViewTransition: cb => {
      phases.push({
        stage: 'before-cb',
        from: fromEl.style.viewTransitionName,
        fromActive: fromEl.dataset.qbankVtActive,
        hasClass: classes.has('local-transition'),
      });
      cb();
      phases.push({
        stage: 'after-cb',
        from: fromEl.style.viewTransitionName,
        to: toEl.style.viewTransitionName,
        toActive: toEl.dataset.qbankVtActive,
      });
      return {
        ready: Promise.resolve(),
        finished,
      };
    },
  };

  let updated = false;
  runSharedElementTransition({
    fromEl,
    toSelector: '[data-target]',
    name: 'memory-detail',
    update: () => { updated = true; },
  });

  assert.equal(updated, true);
  assert.deepEqual(phases, [
    { stage: 'before-cb', from: 'memory-detail', fromActive: 'true', hasClass: true },
    { stage: 'after-cb', from: 'card-foo', to: 'memory-detail', toActive: 'true' },
  ]);

  resolveFinished();
  await finished;
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.equal(fromEl.style.viewTransitionName, 'card-foo');
  assert.equal(toEl.style.viewTransitionName, '');
  assert.equal(fromEl.dataset.qbankVtActive, undefined);
  assert.equal(toEl.dataset.qbankVtActive, undefined);
  assert.equal(classes.has('local-transition'), false);
}));
