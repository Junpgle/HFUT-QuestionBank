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

test('公开题库与私有题库按统一的 UTC 时间戳交错排序，并保留同时间顺序', () => {
  const timestamp = value => Date.parse(value) / 1000;
  const banks = [
    {id:'public-old',file:'old.json'},
    {id:'public-new',file:'new.json'},
    {id:'private-new',privateBank:true,updatedAt:'2026-12-06 13:00:00'},
    {id:'private-middle',privateBank:true,updatedAt:'2026-12-06T12:00:00+00:00'},
    {id:'private-tie',privateBank:true,updatedAt:'2026-12-06 11:00:00'},
    {id:'private-invalid',privateBank:true,updatedAt:'invalid'},
    {id:'private-missing',privateBank:true},
  ];
  const sorted = sortBanksByUpdatedAt(banks, {
    'old.json':timestamp('2026-12-06T10:00:00Z'),
    'new.json':timestamp('2026-12-06T11:00:00Z'),
  });
  assert.deepEqual(sorted.map(bank=>bank.id), [
    'private-new','private-middle','public-new','private-tie','public-old','private-invalid','private-missing',
  ]);
  assert.equal(sorted[0].bankUpdatedAt, timestamp('2026-12-06T13:00:00Z'));
  assert.equal(sorted[1].bankUpdatedAt, timestamp('2026-12-06T12:00:00Z'));
  assert.equal(sorted[5].bankUpdatedAt, null);
  assert.equal(sorted[6].bankUpdatedAt, null);
  assert.equal(getBankUpdateLabel(sorted[0].bankUpdatedAt, new Date('2026-12-06T13:30:00Z')), '今天更新');
});
