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

test('仅在明暗实际切换且允许动效时开启主题过渡', () => {
  let dark = false;
  let reducedMotion = false;
  const transient = new Set();
  const timers = [];
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = {
    documentElement: {classList: {
      add: name => { if (name === 'dark') dark = true; else transient.add(name); },
      remove: name => { if (name === 'dark') dark = false; else transient.delete(name); },
      contains: name => (name === 'dark' ? dark : transient.has(name)),
    }},
    querySelector: () => null,
  };
  globalThis.window = {
    matchMedia: query => ({matches: query.includes('reduced-motion') ? reducedMotion : false}),
    setTimeout: fn => timers.push(fn),
  };
  try {
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(dark, true);
    assert.equal(transient.has('theme-transition'), true);
    // 明暗未变化时不重复开启过渡。
    applyTheme(THEME_MODES.DARK, {animate: true});
    assert.equal(timers.length, 1);
    timers.shift()();
    assert.equal(transient.has('theme-transition'), false);
    // 系统要求减少动效时直接切换。
    reducedMotion = true;
    applyTheme(THEME_MODES.LIGHT, {animate: true});
    assert.equal(dark, false);
    assert.equal(transient.has('theme-transition'), false);
    // 首次加载等非动画调用不触碰过渡类名。
    applyTheme(THEME_MODES.DARK);
    assert.equal(dark, true);
    assert.equal(timers.length, 0);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
