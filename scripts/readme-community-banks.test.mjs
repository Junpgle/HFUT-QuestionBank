import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countQuestionRows,
  renderBuiltInBankTable,
  renderCommunityBankTable,
  replaceGeneratedBlock,
} from './readme-community-banks.mjs';

test('统计数组、questions 字段和分章节题库', () => {
  assert.equal(countQuestionRows([{ id: 1 }, { id: 2 }]), 2);
  assert.equal(countQuestionRows({ questions: [{ id: 1 }], metadata: {} }), 1);
  assert.equal(countQuestionRows({ 1: [{ id: 1 }], 2: [{ id: 2 }, { id: 3 }] }), 3);
});

test('普通课程与智慧马院题库自动分列', () => {
  const result = renderBuiltInBankTable([
    { name: '普通课程', shortName: '普通课程', questionCount: 2, file: 'ordinary.json' },
    { name: '合工大智慧马院-马克思主义基本原理', shortName: '马院马原', questionCount: 3, file: 'smart.json', tags: ['智慧马院'] },
  ]);
  assert.match(result, /共 2 套内置课程题库，其中智慧马院题库 1 套/);
  assert.ok(result.includes('[普通课程（2 题）](hfut-quiz_cf/public/ordinary.json)'));
  assert.ok(result.includes('[马院马原（3 题）](hfut-quiz_cf/public/smart.json)'));
});

test('生成社区题库表并保留题库链接、来源和贡献者', () => {
  const result = renderCommunityBankTable([{
    name: '汉语综合能力实训',
    category: '公共课程',
    questionCount: 219,
    source: '学习通自测',
    contributor: '六十元',
    file: 'community-example.json',
  }]);
  assert.match(result, /共 1 套已审核收录的社区题库/);
  assert.ok(result.includes('[汉语综合能力实训](hfut-quiz_cf/public/community-example.json)'));
  assert.match(result, /219 题/);
  assert.match(result, /学习通自测/);
  assert.match(result, /六十元/);
});

test('表格单元格中的竖线会转义', () => {
  const result = renderCommunityBankTable([{
    name: '题库',
    category: '公共课程',
    questionCount: 1,
    source: '来源 A | 来源 B',
    contributor: '用户',
    file: 'community-example.json',
  }]);
  assert.ok(result.includes('来源 A \\| 来源 B'));
});

test('只替换两个标记之间的生成内容', () => {
  const source = ['before', '<!-- START -->', 'old', '<!-- END -->', 'after'].join('\n');
  const expected = ['before', '<!-- START -->', 'new', '<!-- END -->', 'after'].join('\n');
  assert.equal(
    replaceGeneratedBlock(source, '<!-- START -->', '<!-- END -->', 'new'),
    expected,
  );
});

test('生成区标记异常时明确失败', () => {
  assert.throws(
    () => replaceGeneratedBlock('no markers', '<!-- START -->', '<!-- END -->', 'new'),
    /标记缺失/,
  );
});
