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
