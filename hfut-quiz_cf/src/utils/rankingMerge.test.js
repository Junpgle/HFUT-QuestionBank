import test from 'node:test';
import assert from 'node:assert/strict';
import {mergePrivateAndSharedRanking} from './rankingMerge.js';

test('将智慧马院与付费题库的同题统计合并后统一排序', () => {
  const questionReferences = new Map([
    ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}],
    ['PRV-bank-Q2', {id:'PRV-bank-Q2', category:'第二章'}]
  ]);
  const rows = mergePrivateAndSharedRanking({
    privateRows: [
      {questionId:'PRV-bank-Q1', errorCount:3, totalAttempts:10, userCount:2},
      {questionId:'PRV-bank-Q2', errorCount:5, totalAttempts:10, userCount:3}
    ],
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', questionTitle:'题目一', errorCount:7, totalAttempts:20},
      {questionId:'HGD-XIGAI-Q2', questionTitle:'题目二', errorCount:1, totalAttempts:2},
      {questionId:'HGD-XIGAI-Q3', errorCount:100, totalAttempts:100}
    ],
    sourceQuestions: [
      {id:'HGD-XIGAI-Q1'},
      {id:'HGD-XIGAI-Q2'},
      {id:'HGD-XIGAI-Q3'}
    ],
    matches: [
      {status:'matched', previousId:'PRV-bank-Q1'},
      {status:'matched', previousId:'PRV-bank-Q2'},
      {status:'ambiguous', previousId:null}
    ],
    questionReferences,
    limit:50
  });

  assert.deepEqual(rows.map(row => row.questionId), ['PRV-bank-Q1', 'PRV-bank-Q2']);
  assert.equal(rows[0].errorCount, 10);
  assert.equal(rows[0].totalAttempts, 30);
  assert.equal(rows[0].errorRate, 33);
  assert.equal(rows[1].errorCount, 6);
  assert.equal(rows[1].totalAttempts, 12);
  assert.equal(rows[1].errorRate, 50);
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[1].rank, 2);
  assert.equal('userCount' in rows[0], false);
});

test('只合并无歧义且能映射到付费题库现存题目的来源统计', () => {
  const rows = mergePrivateAndSharedRanking({
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', errorCount:8, totalAttempts:10},
      {questionId:'HGD-XIGAI-Q2', errorCount:9, totalAttempts:10}
    ],
    sourceQuestions: [{id:'HGD-XIGAI-Q1'}, {id:'HGD-XIGAI-Q2'}],
    matches: [
      {status:'matched', previousId:'PRV-bank-Q1'},
      {status:'new', previousId:null}
    ],
    questionReferences: new Map([
      ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}]
    ])
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].questionId, 'PRV-bank-Q1');
  assert.equal(rows[0].errorCount, 8);
});

test('来源统计暂时为空时保留付费题库原有数据', () => {
  const rows = mergePrivateAndSharedRanking({
    privateRows: [{questionId:'PRV-bank-Q1', errorCount:4, totalAttempts:8}],
    questionReferences: new Map([
      ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}]
    ])
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].errorCount, 4);
  assert.equal(rows[0].errorRate, 50);
});
