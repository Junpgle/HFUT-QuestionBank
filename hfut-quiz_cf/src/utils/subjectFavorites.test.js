import test from 'node:test';
import assert from 'node:assert/strict';
import {readSubjectFavorites, writeSubjectFavorites, toggleSubjectFavorite, sortHomeSubjects, SUBJECT_FAVORITES_KEY} from './subjectFavorites.js';

const storageWith = initial => {
  const map = new Map(Object.entries(initial || {}));
  return {getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)), map};
};

test('收藏读取会忽略非法内容、非字符串与重复项', () => {
  assert.deepEqual(readSubjectFavorites(storageWith({'hf_subject_favorites': '["a","a","b",1,null]'})), ['a', 'b']);
  assert.deepEqual(readSubjectFavorites(storageWith({'hf_subject_favorites': '{"a":true}'})), []);
  assert.deepEqual(readSubjectFavorites(storageWith({'hf_subject_favorites': 'not json'})), []);
  assert.deepEqual(readSubjectFavorites(storageWith({})), []);
  assert.deepEqual(readSubjectFavorites(undefined), []);
});

test('写入与切换收藏会去重并持久化', () => {
  const storage = storageWith();
  assert.deepEqual(writeSubjectFavorites(['a', 'a', '', 'b'], storage), ['a', 'b']);
  assert.equal(storage.map.get(SUBJECT_FAVORITES_KEY), '["a","b"]');
  assert.deepEqual(toggleSubjectFavorite(['a'], 'b', storage), ['a', 'b']);
  assert.deepEqual(toggleSubjectFavorite(['a', 'b'], 'a', storage), ['b']);
  assert.equal(storage.map.get(SUBJECT_FAVORITES_KEY), '["b"]');
});

test('存储不可用时仍然返回内存中的结果', () => {
  const broken = {getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }};
  assert.deepEqual(readSubjectFavorites(broken), []);
  assert.deepEqual(writeSubjectFavorites(['x'], broken), ['x']);
});

test('首页排序：收藏在前，其次最近刷题，其余保持原顺序', () => {
  const list = [
    {id: 'a'},
    {id: 'b', lastBrushedTime: '2026-12-01T00:00:00Z'},
    {id: 'c', lastBrushedTime: '2026-12-05T00:00:00Z'},
    {id: 'd'},
  ];
  assert.deepEqual(sortHomeSubjects(list, []).map(s => s.id), ['c', 'b', 'a', 'd']);
  // 收藏的按收藏先后排列，后收藏的更靠前。
  assert.deepEqual(sortHomeSubjects(list, ['d', 'a']).map(s => s.id), ['a', 'd', 'c', 'b']);
  // 不修改传入的数组。
  assert.deepEqual(list.map(s => s.id), ['a', 'b', 'c', 'd']);
});
