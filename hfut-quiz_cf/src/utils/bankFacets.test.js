import test from 'node:test';
import assert from 'node:assert/strict';
import {toggleInSet, matchesFacets, filterByFacets} from './bankFacets.js';

const banks = [
    {name: '甲', category: '思想政治', tags: ['学习通自测']},
    {name: '乙', category: '思想政治', tags: ['学习通自测', 'AI 解析']},
    {name: '丙', category: '专业课程', tags: ['AI 解析']},
    {name: '丁', tags: ['慕课']},
];

test('切换筛选条件不会重复，再次点击取消', () => {
    assert.deepEqual(toggleInSet([], 'a'), ['a']);
    assert.deepEqual(toggleInSet(['a'], 'b'), ['a', 'b']);
    assert.deepEqual(toggleInSet(['a', 'b'], 'a'), ['b']);
});

test('没有勾选任何条件时不限制', () => {
    assert.deepEqual(banks.filter(b => matchesFacets(b)), banks);
});

test('分类多选取并集，标签多选取交集，两者同时满足才算匹配', () => {
    assert.deepEqual(filterByFacets(banks, {categories: ['思想政治', '专业课程']}).map(b => b.name), ['甲', '乙', '丙']);
    assert.deepEqual(filterByFacets(banks, {tags: ['学习通自测']}).map(b => b.name), ['甲', '乙']);
    assert.deepEqual(filterByFacets(banks, {tags: ['学习通自测', 'AI 解析']}).map(b => b.name), ['乙']);
    assert.deepEqual(filterByFacets(banks, {categories: ['思想政治'], tags: ['AI 解析']}).map(b => b.name), ['乙']);
    // 未填分类的题库归入「其他」。
    assert.deepEqual(filterByFacets(banks, {categories: ['其他']}).map(b => b.name), ['丁']);
});

test('搜索与条件筛选同时生效', () => {
    assert.deepEqual(filterByFacets(banks, {tags: ['AI 解析'], query: '丙'}).map(b => b.name), ['丙']);
    assert.deepEqual(filterByFacets(banks, {categories: ['思想政治'], query: '丁'}).map(b => b.name), []);
});
