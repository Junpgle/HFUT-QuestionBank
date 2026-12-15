import test from 'node:test';
import assert from 'node:assert/strict';
import {mergePrivateAndSharedRanking,mergeSharedAndPrivateRanking} from './rankingMerge.js';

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
      {status:'matched', previousId:'PRV-bank-Q1', answerChanged:false},
      {status:'matched', previousId:'PRV-bank-Q2', answerChanged:false},
      {status:'ambiguous', previousId:null, answerChanged:false}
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

test('不把答案已修订的题目历史统计并入当前题目', () => {
  const rows = mergePrivateAndSharedRanking({
    privateRows: [{questionId:'PRV-bank-Q1', errorCount:2, totalAttempts:5}],
    sharedRows: [{questionId:'HGD-XIGAI-Q1', errorCount:9, totalAttempts:10}],
    sourceQuestions: [{id:'HGD-XIGAI-Q1'}],
    matches: [{status:'matched', previousId:'PRV-bank-Q1', answerChanged:true}],
    questionReferences: new Map([
      ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}]
    ])
  });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].errorCount, 2);
  assert.equal(rows[0].totalAttempts, 5);
});

test('同一来源题或目标题出现多重映射时，不合并歧义统计', () => {
  const references = new Map([
    ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}],
    ['PRV-bank-Q2', {id:'PRV-bank-Q2', category:'第二章'}]
  ]);
  const rows = mergePrivateAndSharedRanking({
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', errorCount:8, totalAttempts:10},
      {questionId:'HGD-XIGAI-Q2', errorCount:6, totalAttempts:10}
    ],
    sourceQuestions: [{id:'HGD-XIGAI-Q1'}, {id:'HGD-XIGAI-Q2'}],
    matches: [
      {status:'matched', previousId:'PRV-bank-Q1', answerChanged:false},
      {status:'matched', previousId:'PRV-bank-Q1', answerChanged:false}
    ],
    questionReferences: references
  });

  assert.equal(rows.length, 0);
});

test('只合并无歧义且能映射到付费题库现存题目的来源统计', () => {
  const rows = mergePrivateAndSharedRanking({
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', errorCount:8, totalAttempts:10},
      {questionId:'HGD-XIGAI-Q2', errorCount:9, totalAttempts:10}
    ],
    sourceQuestions: [{id:'HGD-XIGAI-Q1'}, {id:'HGD-XIGAI-Q2'}],
    matches: [
      {status:'matched', previousId:'PRV-bank-Q1', answerChanged:false},
      {status:'new', previousId:null, answerChanged:false}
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

test('免费版榜单也合并已解锁付费版的同题统计，并保留免费题目 ID', () => {
  const rows = mergeSharedAndPrivateRanking({
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', questionTitle:'题目一', errorCount:3, totalAttempts:10},
      {questionId:'HGD-XIGAI-Q2', questionTitle:'题目二', errorCount:1, totalAttempts:5}
    ],
    privateRows: [
      {questionId:'PRV-bank-Q1', errorCount:7, totalAttempts:20},
      {questionId:'PRV-bank-ONLY', errorCount:99, totalAttempts:100}
    ],
    sourceQuestions: [
      {id:'HGD-XIGAI-Q1', question:'题目一', category:'第一章'},
      {id:'HGD-XIGAI-Q2', question:'题目二', category:'第二章'}
    ],
    pairs: [
      {publicId:'HGD-XIGAI-Q1', privateId:'PRV-bank-Q1'},
      {publicId:'HGD-XIGAI-Q2', privateId:'PRV-bank-Q2'}
    ],
    limit:50
  });

  assert.deepEqual(rows.map(row => row.questionId), ['HGD-XIGAI-Q1', 'HGD-XIGAI-Q2']);
  assert.equal(rows[0].errorCount, 10);
  assert.equal(rows[0].totalAttempts, 30);
  assert.equal(rows[0].errorRate, 33);
  assert.equal(rows[1].errorCount, 1);
  assert.equal(rows[1].totalAttempts, 5);
  assert.equal(rows[0].questionTitle, '题目一');
  assert.equal(rows[0].category, '第一章');
});

test('免费版榜单会显示只有付费版作答过的同题统计',()=>{
  const rows=mergeSharedAndPrivateRanking({
    sharedRows:[],
    privateRows:[{questionId:'PRV-bank-Q1',errorCount:6,totalAttempts:9}],
    sourceQuestions:[{id:'HGD-XIGAI-Q1',question:'题目一',category:'第一章'}],
    pairs:[{publicId:'HGD-XIGAI-Q1',privateId:'PRV-bank-Q1'}],
    limit:50
  });
  assert.equal(rows.length,1);
  assert.equal(rows[0].questionId,'HGD-XIGAI-Q1');
  assert.equal(rows[0].errorCount,6);
  assert.equal(rows[0].totalAttempts,9);
  assert.equal(rows[0].errorRate,67);
});

test('免费版榜单不合并一对多或多对一的歧义映射', () => {
  const rows = mergeSharedAndPrivateRanking({
    privateRows: [{questionId:'PRV-bank-Q1', errorCount:9, totalAttempts:10}],
    sourceQuestions: [
      {id:'HGD-XIGAI-Q1', question:'题目一', category:'第一章'},
      {id:'HGD-XIGAI-Q2', question:'题目二', category:'第二章'}
    ],
    pairs: [
      {publicId:'HGD-XIGAI-Q1', privateId:'PRV-bank-Q1'},
      {publicId:'HGD-XIGAI-Q2', privateId:'PRV-bank-Q1'}
    ]
  });

  assert.equal(rows.length, 0);
});
