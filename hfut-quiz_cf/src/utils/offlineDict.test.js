import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lookupOfflineText } from './offlineDict.js';

const dict = JSON.parse(readFileSync(new URL('../data/enZhDict.json', import.meta.url), 'utf8'));

test('offlineDict 拒绝 Object.prototype 上的属性名', () => {
  for (const key of ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__']) {
    const res = lookupOfflineText(key, dict);
    assert.equal(res?.found, false, `expected prototype key "${key}" not to match`);
  }
});

test('offlineDict 正常查询词典中已收录单词', () => {
  const sampleKey = Object.hasOwn(dict, 'apple') ? 'apple' : Object.keys(dict)[0];
  const res = lookupOfflineText(sampleKey, dict);
  assert.equal(res?.found, true, `expected "${sampleKey}" to match`);
  assert.ok(res?.meaning);
});
