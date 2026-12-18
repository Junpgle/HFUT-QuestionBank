import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFontScalePercent,
  clampFontScalePercent,
  DEFAULT_FONT_SCALE_PERCENT,
  FONT_SCALE_CHANGED_EVENT,
  FONT_SCALE_STORAGE_KEY,
  getFontScalePercent,
  resetFontScalePercent,
  setFontScalePercent,
} from './fontScale.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

function createMockRoot() {
  const props = new Map();
  return {
    props,
    style: {
      setProperty: (name, value) => { props.set(name, value); },
    },
  };
}

test('clampFontScalePercent 正确限制范围、取整并处理非法输入', () => {
  assert.equal(clampFontScalePercent(null), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent(undefined), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent(''), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent('   '), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent('abc'), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent(Number.NaN), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent(Infinity), DEFAULT_FONT_SCALE_PERCENT);
  assert.equal(clampFontScalePercent(20), 50);
  assert.equal(clampFontScalePercent('49'), 50);
  assert.equal(clampFontScalePercent(180), 150);
  assert.equal(clampFontScalePercent('151'), 150);
  assert.equal(clampFontScalePercent(112.6), 113);
  assert.equal(clampFontScalePercent('98.4'), 98);
});

test('getFontScalePercent 读取并校验存储，存储抛错时安全回退', () => {
  assert.equal(getFontScalePercent(createMemoryStorage()), 100);
  assert.equal(getFontScalePercent(createMemoryStorage({ [FONT_SCALE_STORAGE_KEY]: '132' })), 132);
  assert.equal(getFontScalePercent(createMemoryStorage({ [FONT_SCALE_STORAGE_KEY]: '300' })), 150);
  assert.equal(getFontScalePercent(createMemoryStorage({ [FONT_SCALE_STORAGE_KEY]: 'bad' })), 100);
  assert.equal(
    getFontScalePercent({
      getItem: () => { throw new Error('SecurityError'); },
    }),
    100,
  );
});

test('applyFontScalePercent 正确设置 CSS 变量 --qbank-font-scale', () => {
  const root = createMockRoot();
  assert.equal(applyFontScalePercent(50, root), 50);
  assert.equal(root.props.get('--qbank-font-scale'), '0.5');

  assert.equal(applyFontScalePercent(100, root), 100);
  assert.equal(root.props.get('--qbank-font-scale'), '1');

  assert.equal(applyFontScalePercent(150, root), 150);
  assert.equal(root.props.get('--qbank-font-scale'), '1.5');
});

test('setFontScalePercent 与 resetFontScalePercent 持久化、应用并派发事件', () => {
  const storage = createMemoryStorage();
  const root = createMockRoot();
  const events = [];
  const target = {
    dispatchEvent: event => { events.push(event); },
  };

  const applied = setFontScalePercent(125, { storage, root, target });
  assert.equal(applied, 125);
  assert.equal(storage.getItem(FONT_SCALE_STORAGE_KEY), '125');
  assert.equal(root.props.get('--qbank-font-scale'), '1.25');
  assert.equal(events.length, 1);
  assert.equal(events[0].type, FONT_SCALE_CHANGED_EVENT);
  assert.equal(events[0].detail, 125);

  const reset = resetFontScalePercent({ storage, root, target });
  assert.equal(reset, 100);
  assert.equal(storage.getItem(FONT_SCALE_STORAGE_KEY), '100');
  assert.equal(root.props.get('--qbank-font-scale'), '1');
  assert.equal(events.length, 2);
  assert.equal(events[1].type, FONT_SCALE_CHANGED_EVENT);
  assert.equal(events[1].detail, 100);

  // 存储写入抛错时仍正常更新 DOM 与事件
  const throwingStorage = {
    setItem: () => { throw new Error('QuotaExceededError'); },
  };
  assert.equal(setFontScalePercent(75, { storage: throwingStorage, root, target }), 75);
  assert.equal(root.props.get('--qbank-font-scale'), '0.75');
  assert.equal(events[2].detail, 75);
});
