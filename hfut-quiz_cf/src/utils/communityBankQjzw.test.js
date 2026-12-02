import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCommunityBank, COMMUNITY_BANKS} from './communityBanks.js';
import {communityQuestionBelongs} from './communityBankContract.js';
import {getQuestionSubjectId} from './questionId.js';
import {SUBJECTS} from '../config/quizConfig.js';

const subjectId = 'community-538f00090bbd1b1402e034d8f5ed0121';
const hash = '538f00090bbd1b1402e034d8f5ed0121';
const subject = SUBJECTS.find(s => s.id === subjectId);
const source = JSON.parse(readFileSync(new URL('../../public/community-538f00090bbd1b1402e034d8f5ed0121.json', import.meta.url), 'utf8'));

test('舌尖上的植物学题库保留题量、题型、稳定 ID 与章节', () => {
  assert.ok(subject, '注册表应包含舌尖上的植物学');
  assert.equal(subject.communityBank, true);
  assert.equal(subject.communityRegistryId, subjectId);
  assert.equal(subject.questionCount, 429);
  assert.equal(subject.name, '舌尖上的植物学');
  assert.deepEqual(subject.lectures, [{id: 1, name: '全部题目'}]);

  const bank = parseCommunityBank(source, subject);
  const rows = bank[1];
  assert.equal(rows.length, 429);
  assert.deepEqual(rows.reduce((acc, q) => (acc[q.type] = (acc[q.type] || 0) + 1, acc), {}), {single: 212, multiple: 20, fill: 12, judgment: 180, big: 5});
  assert.equal(new Set(rows.map(q => q.id)).size, 429);
  assert.deepEqual(rows.map(q => q.id), Array.from({length: 429}, (_, i) => 'COMM-' + hash + '-Q' + (i + 1)));
  assert.deepEqual(subject.getChapters(bank), [{id: 1, name: '全部题目'}]);
});

test('舌尖上的植物学题目答案下标与题型一致', () => {
  const bank = parseCommunityBank(source, subject);
  for (const q of bank[1]) {
    if (q.type === 'single' || q.type === 'multiple') {
      assert.ok(q.options.length >= 2 && q.options.length <= 8, q.id + ' 选项数量');
      assert.ok(q.rawAnswer.length > 0, q.id + ' 缺少答案');
      assert.ok(q.rawAnswer.every(i => Number.isInteger(i) && i >= 0 && i < q.options.length), q.id + ' 答案越界');
      assert.equal(q.type === 'single', q.rawAnswer.length === 1, q.id + ' 单选/多选答案数量');
    } else if (q.type === 'judgment') {
      assert.deepEqual(q.options, ['正确', '错误']);
      assert.ok(q.rawAnswer[0] === 0 || q.rawAnswer[0] === 1, q.id + ' 判断题答案');
    } else {
      assert.equal(q.options.length, 1);
      assert.ok(q.options[0].trim() && q.options[0] !== '暂无答案', q.id + ' 缺少参考答案');
      assert.deepEqual(q.rawAnswer, [0]);
    }
  }
});

test('舌尖上的植物学题目 ID 映射回本科目，不与其它题库混用', () => {
  assert.equal(communityQuestionBelongs(subjectId, 'COMM-' + hash + '-Q429'), true);
  assert.equal(communityQuestionBelongs(subjectId, 'COMM-' + hash + '-Q0'), false);
  assert.equal(communityQuestionBelongs(subjectId, 'COMM-' + '0'.repeat(32) + '-Q1'), false);
  assert.equal(getQuestionSubjectId('COMM-' + hash + '-Q1'), subjectId);
  assert.equal(COMMUNITY_BANKS.filter(b => b.id === subjectId).length, 1);
  assert.equal(source.every(q => communityQuestionBelongs(subjectId, q.id)), true);
});
