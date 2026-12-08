import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTheme, THEME_MODES} from './theme.js';

test('系统栏颜色与实际深浅色同步，跟随系统时也正确更新', () => {
  let dark = false;
  let systemDark = false;
  let themeColor;
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = {
    documentElement: {classList: {
      add: () => { dark = true; },
      remove: () => { dark = false; },
      contains: () => dark,
    }},
    querySelector: selector => {
      assert.equal(selector, 'meta[name="theme-color"]');
      return {setAttribute: (name, value) => {
        assert.equal(name, 'content');
        themeColor = value;
      }};
    },
  };
  globalThis.window = {matchMedia: () => ({matches: systemDark})};
  try {
    applyTheme(THEME_MODES.DARK);
    assert.equal(dark, true);
    assert.equal(themeColor, '#020617');
    applyTheme(THEME_MODES.LIGHT);
    assert.equal(dark, false);
    assert.equal(themeColor, '#f8fafc');
    systemDark = true;
    applyTheme(THEME_MODES.SYSTEM);
    assert.equal(dark, true);
    assert.equal(themeColor, '#020617');
    systemDark = false;
    applyTheme(THEME_MODES.SYSTEM);
    assert.equal(dark, false);
    assert.equal(themeColor, '#f8fafc');
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('仅在明暗实际切换、允许动效且支持 View Transitions 时开启主题过渡', async () => {
  let dark = false;
  let reducedMotion = false;
  let themeColor = '';
  let viewTransitionCount = 0;
  let throwOnStart = false;
  const transient = new Set();
  const pendingTransitions = [];
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;

  globalThis.document = {
    documentElement: {classList: {
      add: name => { if (name === 'dark') dark = true; else transient.add(name); },
      remove: name => { if (name === 'dark') dark = false; else transient.delete(name); },
      contains: name => (name === 'dark' ? dark : transient.has(name)),
    }},
    querySelector: () => ({setAttribute: (_name, value) => { themeColor = value; }}),
    startViewTransition: cb => {
      viewTransitionCount += 1;
      if (throwOnStart) throw new Error('boom');
      cb();
      let resolveFinished;
      const finished = new Promise(resolve => { resolveFinished = resolve; });
      pendingTransitions.push({resolveFinished, finished});
      return {ready: Promise.resolve(), finished};
    },
  };
  globalThis.window = {
    matchMedia: query => ({matches: query.includes('reduced-motion') ? reducedMotion : false}),
  };

  const flush = () => new Promise(resolve => setTimeout(resolve, 0));

  try {
    // 1. 首次切换且允许动效：挂载 theme-transition 并在 finished 后清理
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(dark, true);
    assert.equal(themeColor, '#020617');
    assert.equal(viewTransitionCount, 1);
    assert.equal(transient.has('theme-transition'), true);

    // 2. 明暗未变化时不触发过渡
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(viewTransitionCount, 1);

    pendingTransitions.shift().resolveFinished();
    await flush();
    assert.equal(transient.has('theme-transition'), false);

    // 3. 系统要求减少动效时直接切换，不调用 startViewTransition
    reducedMotion = true;
    applyTheme(THEME_MODES.LIGHT, {animate: true});
    assert.equal(dark, false);
    assert.equal(themeColor, '#f8fafc');
    assert.equal(viewTransitionCount, 1);
    assert.equal(transient.has('theme-transition'), false);

    // 4. 非动画调用（如首屏加载）不调用 startViewTransition
    reducedMotion = false;
    applyTheme(THEME_MODES.DARK);
    assert.equal(dark, true);
    assert.equal(viewTransitionCount, 1);
    assert.equal(transient.has('theme-transition'), false);

    // 5. 快速连续切换：先完成的第一轮不能提前移掉第二轮的 theme-transition
    applyTheme(THEME_MODES.LIGHT, {animate: true});
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(viewTransitionCount, 3);
    assert.equal(transient.has('theme-transition'), true);

    pendingTransitions.shift().resolveFinished();
    await flush();
    assert.equal(transient.has('theme-transition'), true);

    pendingTransitions.shift().resolveFinished();
    await flush();
    assert.equal(transient.has('theme-transition'), false);

    // 6. startViewTransition 同步抛错时仍正常切换主题并清理类名
    throwOnStart = true;
    applyTheme(THEME_MODES.LIGHT, {animate: true});
    assert.equal(dark, false);
    assert.equal(themeColor, '#f8fafc');
    assert.equal(transient.has('theme-transition'), false);

    // 7. 浏览器不支持 startViewTransition 时直接切换
    delete globalThis.document.startViewTransition;
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(dark, true);
    assert.equal(themeColor, '#020617');
    assert.equal(transient.has('theme-transition'), false);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
