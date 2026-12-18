import test from 'node:test';
import assert from 'node:assert/strict';
import { diffTextSegments, diffOptionList, diffQuestionPair } from './questionDiff.js';

test('similar Chinese stems highlight only differing words and keep ASCII words intact', () => {
  const resA = diffTextSegments(
    '关于创新创业的说法，下列说法正确的是？',
    '关于创新创业的说法，下列说法错误的是？'
  );
  assert.equal(resA.hasDiff, true);
  assert.deepEqual(
    resA.segments.filter(part => part.diff).map(part => part.text),
    ['正确']
  );

  const resB = diffTextSegments(
    '在 Agile 开发中，迭代周期不超过 30 天',
    '在 Scrum 开发中，迭代周期不超过 60 天'
  );
  assert.equal(resB.hasDiff, true);
  assert.deepEqual(
    resB.segments.filter(part => part.diff).map(part => part.text),
    ['Agile', '30']
  );
});

test('identical stems produce no diff segments', () => {
  const res = diffTextSegments(
    '大学生创新创业训练计划包括哪些项目类型？',
    '大学生创新创业训练计划包括哪些项目类型？'
  );
  assert.equal(res.hasDiff, false);
  assert.equal(res.comparable, true);
  assert.deepEqual(res.segments, [{ text: '大学生创新创业训练计划包括哪些项目类型？', diff: false }]);
});

test('unrelated long texts do not trigger full-text underline noise', () => {
  const res = diffTextSegments(
    '商业模式画布包含九个核心构建模块，用于描述企业如何创造、传递和获取价值。',
    '马克思主义基本原理揭示了人类社会发展的一般规律和资本主义运行的特殊规律。'
  );
  assert.equal(res.hasDiff, false);
  assert.equal(res.comparable, false);
  assert.equal(res.segments.some(part => part.diff), false);
});

test('diffOptionList distinguishes identical, near-match, and unique options', () => {
  const optionsA = ['固定成本', '不超过 30 天', '仅甲公司独有的条款'];
  const optionsB = ['固定成本', '不超过 60 天', '完全不相关的备选条目'];

  const diffA = diffOptionList(optionsA, optionsB, { allowFullDiff: true });
  assert.equal(diffA[0].hasDiff, false);
  assert.equal(diffA[1].hasDiff, true);
  assert.deepEqual(
    diffA[1].segments.filter(part => part.diff).map(part => part.text),
    ['30']
  );
  assert.equal(diffA[2].hasDiff, true);
  assert.deepEqual(diffA[2].segments, [{ text: '仅甲公司独有的条款', diff: true }]);
});

test('diffQuestionPair detects fill/big reference answer differences', () => {
  const q1 = {
    id: 'Q1',
    type: 'fill',
    question: '创新创业的三大核心要素包括团队、机会和（）。',
    options: ['资源'],
  };
  const q2 = {
    id: 'Q2',
    type: 'fill',
    question: '创新创业的三大核心要素包括团队、资源和（）。',
    options: ['机会'],
  };

  const pair = diffQuestionPair(q1, q2, q => q.options?.[0] ?? '');
  assert.equal(pair.hasAnyDiff, true);
  assert.deepEqual(pair.stemA.segments.filter(p => p.diff).map(p => p.text), ['机会']);
  assert.deepEqual(pair.stemB.segments.filter(p => p.diff).map(p => p.text), ['资源']);
  assert.equal(pair.answerA.hasDiff, true);
  assert.equal(pair.answerB.hasDiff, true);
  assert.deepEqual(pair.answerA.segments, [{ text: '资源', diff: true }]);
  assert.deepEqual(pair.answerB.segments, [{ text: '机会', diff: true }]);
});
