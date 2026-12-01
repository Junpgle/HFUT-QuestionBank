import test from 'node:test';
import assert from 'node:assert/strict';
import {getBankUpdateLabel, sortBanksByUpdatedAt} from './bankUpdates.js';

const localTimestamp = (daysAgo, hour = 12) => new Date(2026, 11, 1 - daysAgo, hour).getTime() / 1000;

test('题库按题目数据文件的最近更新时间倒序排列', () => {
  const banks = [
    {id:'a', file:'a.json'},
    {id:'b', file:'b.json'},
    {id:'c', file:'c.json'},
    {id:'d', file:'d.json', supplement:{file:'d-supplement.json'}},
    {id:'unknown'},
  ];
  const sorted = sortBanksByUpdatedAt(banks, {
    'a.json':100,
    'b.json':300,
    'c.json':100,
    'd.json':200,
    'd-supplement.json':400,
  });
  assert.deepEqual(sorted.map(bank=>bank.id), ['d','b','a','c','unknown']);
  assert.equal(sorted[0].bankUpdatedAt, 400);
  assert.equal(sorted[1].bankUpdatedAt, 300);
  assert.equal(sorted[2].bankUpdatedAt, 100);
});

test('同一更新时间保持原有顺序，缺少更新时间的题库排在最后', () => {
  const banks = [{id:'first',file:'a.json'},{id:'second',file:'b.json'},{id:'unknown'}];
  const sorted = sortBanksByUpdatedAt(banks, {'a.json':100,'b.json':100});
  assert.deepEqual(sorted.map(bank=>bank.id), ['first','second','unknown']);
});

test('近三天显示对应的本地日期标签，较早更新不显示标签', () => {
  const now = new Date(2026, 11, 1, 12);
  assert.equal(getBankUpdateLabel(localTimestamp(0, 8), now), '今天更新');
  assert.equal(getBankUpdateLabel(localTimestamp(1, 8), now), '昨天更新');
  assert.equal(getBankUpdateLabel(localTimestamp(2, 8), now), '前天更新');
  assert.equal(getBankUpdateLabel(localTimestamp(3, 8), now), null);
  assert.equal(getBankUpdateLabel(null, now), null);
  assert.equal(getBankUpdateLabel(Number.NaN, now), null);
});
