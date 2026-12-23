import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPRING_GENTLE,
  SPRING_POP,
  SPRING_SNAPPY,
  animateCompletionTimeline,
  canRunAnime,
  clearAnimeStyles,
  createCardHoverHandlers,
  runAnime,
  triggerCelebrateBurst,
  triggerMicroPop,
} from './animeMotion.js';

function createMockElement() {
  const removed = [];
  const style = {
    opacity: '0.5',
    transform: 'translateY(8px)',
    'transform-origin': 'left center',
    removeProperty(prop) {
      removed.push(prop);
      delete style[prop];
    },
  };
  return { style, removed };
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

test('spring presets return valid anime.js v5 spring instances', () => {
  for (const factory of [SPRING_GENTLE, SPRING_SNAPPY, SPRING_POP]) {
    const instance = factory();
    assert.equal(typeof instance.ease, 'function');
    assert.ok(instance.duration > 0);
  }
});

test('canRunAnime returns false without DOM', withDomEnv(async () => {
  delete globalThis.window;
  delete globalThis.document;
  assert.equal(canRunAnime(), false);
  assert.equal(typeof runAnime(null, { opacity: [0, 1] }), 'function');
  assert.equal(typeof triggerMicroPop(null), 'function');
  assert.equal(typeof triggerCelebrateBurst(null), 'function');
  assert.equal(typeof animateCompletionTimeline(null), 'function');
}));

test('canRunAnime respects prefers-reduced-motion: reduce', withDomEnv(async () => {
  globalThis.window = {
    matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  };
  globalThis.document = {
    documentElement: { classList: { contains: () => false } },
  };
  assert.equal(canRunAnime(), false);
  const el = createMockElement();
  const stop = runAnime(el, { opacity: [0, 1] });
  assert.equal(el.style.opacity, '0.5');
  assert.equal(typeof stop, 'function');
  stop();
  const burstStop = triggerCelebrateBurst({ getBoundingClientRect: () => ({ left: 10, top: 10, width: 20, height: 20 }) });
  assert.equal(typeof burstStop, 'function');
  burstStop();
}));

test('canRunAnime skips during all View Transition classes and activeViewTransition', withDomEnv(async () => {
  let activeClass = '';
  globalThis.window = {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  };
  globalThis.document = {
    activeViewTransition: null,
    documentElement: { classList: { contains: cls => cls === activeClass } },
  };
  for (const cls of [
    'local-transition',
    'qbank-tab-transition',
    'qbank-nav-center-transition',
    'qbank-subject-transition',
    'theme-transition',
    'qbank-compare-transition',
    'qbank-dialog-transition',
  ]) {
    activeClass = cls;
    assert.equal(canRunAnime(), false, `expected skip for ${cls}`);
    assert.equal(canRunAnime({ skipDuringVt: false }), true);
  }
  activeClass = '';
  globalThis.document.activeViewTransition = {};
  assert.equal(canRunAnime(), false);
  assert.equal(canRunAnime({ skipDuringVt: false }), true);
}));

test('clearAnimeStyles removes inline animation properties', withDomEnv(async () => {
  const el = createMockElement();
  clearAnimeStyles(el);
  for (const prop of ['opacity', 'transform', 'transform-origin', 'translate', 'scale', 'rotate']) {
    assert.ok(el.removed.includes(prop), `expected ${prop} to be removed`);
  }
}));

test('createCardHoverHandlers returns empty no-op handlers', () => {
  assert.deepEqual(createCardHoverHandlers({ lift: -4, scale: 1.02 }), {});
});

test('runAnime returns cleanup that cancels and clears inline styles', withDomEnv(async () => {
  const listeners = new Map();
  globalThis.window = {
    matchMedia: () => ({
      matches: false,
      addEventListener: (event, fn) => listeners.set(event, fn),
      removeEventListener: event => listeners.delete(event),
    }),
  };
  globalThis.document = {
    documentElement: { classList: { contains: () => false } },
  };
  const el = createMockElement();
  const cleanup = runAnime(el, { opacity: [0, 1], duration: 120 });
  assert.equal(listeners.has('change'), true);
  cleanup();
  assert.equal(listeners.has('change'), false);
  assert.ok(el.removed.includes('opacity'));
  assert.ok(el.removed.includes('transform'));
}));
