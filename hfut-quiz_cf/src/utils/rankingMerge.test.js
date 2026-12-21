import test from 'node:test';
import assert from 'node:assert/strict';
import {mergePrivateAndSharedRanking, buildPersonalWrongRanking, getMultipleOptionErrorStats} from './rankingMerge.js';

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

test('合并共享易错榜时保留私有 optionStats 并按 optionLetterMap 重排合并', () => {
  const questionReferences = new Map([
    ['PRV-bank-Q1', {id:'PRV-bank-Q1', category:'第一章'}],
    ['PRV-bank-Q2', {id:'PRV-bank-Q2', category:'第二章'}]
  ]);
  const rows = mergePrivateAndSharedRanking({
    privateRows: [
      {questionId:'PRV-bank-Q1', errorCount:3, totalAttempts:5, optionStats:{A:2, B:1}},
      {questionId:'PRV-bank-Q2', errorCount:1, totalAttempts:2, optionStats:{C:1}}
    ],
    sharedRows: [
      {questionId:'HGD-XIGAI-Q1', errorCount:5, totalAttempts:10, optionStats:{A:3, BC:2, '忘记了':4, Unknown:2}},
      {questionId:'HGD-XIGAI-Q2', errorCount:4, totalAttempts:8, optionStats:{A:4}}
    ],
    sourceQuestions: [
      {id:'HGD-XIGAI-Q1'},
      {id:'HGD-XIGAI-Q2'}
    ],
    matches: [
      {status:'matched', previousId:'PRV-bank-Q1', answerChanged:false, optionLetterMap:{A:'B', B:'C', C:'A'}},
      {status:'matched', previousId:'PRV-bank-Q2', answerChanged:false}
    ],
    questionReferences
  });

  const q1 = rows.find(row => row.questionId === 'PRV-bank-Q1');
  const q2 = rows.find(row => row.questionId === 'PRV-bank-Q2');
  assert.deepEqual(q1.optionStats, {A:4, B:4, C:2});
  assert.deepEqual(q2.optionStats, {C:1});
});

test('免费榜只取本课程的公共统计，拒绝付费题号及其他课程题号',async()=>{
  const {publicRankingRows}=await import('./rankingMerge.js');
  const free={questionId:'HGD-XIGAI-Q2',errorCount:1};
  assert.deepEqual(publicRankingRows([free,{questionId:'PRV-bank-Q1'},{questionId:'HGD-MAYUAN-Q1'}],'hgdmy-xigai',20),[free]);
});

test('个人易错榜按本地历史统计错题次数、错误率、去重并忽略背题记录', () => {
  const questions = [
    { id: 'Q1', question: '第一题题干', category: '第一章', options: ['甲', '乙', '丙', '丁'] },
    { id: 'Q2', question: '第二题题干', category: '第二章', options: ['对', '错'] },
    { id: 'Q3', question: '第三题题干', category: '第三章', options: ['A', 'B'] }
  ];
  const history = [
    { id: 'h1', questionId: 'Q1', action: 'answer', isCorrect: false, timestamp: '2026-12-01T10:00:00.000Z' },
    { id: 'h1', questionId: 'Q1', action: 'answer', isCorrect: false, timestamp: '2026-12-01T10:00:00.000Z' }, // 重复 id 应去重
    { id: 'h2', questionId: 'Q1', action: 'answer', isCorrect: true, timestamp: '2026-12-02T10:00:00.000Z' },
    { id: 'h3', questionId: 'Q2', action: 'answer', isCorrect: false, timestamp: '2026-12-03T10:00:00.000Z' },
    { id: 'h4', questionId: 'Q2', action: 'answer', objectiveCorrect: false, isCorrect: true, timestamp: '2026-12-04T10:00:00.000Z' },
    { id: 'h5', questionId: 'Q3', action: 'memorize', isCorrect: false, timestamp: '2026-12-05T10:00:00.000Z' }, // memorize 不计入
    { id: 'h6', questionId: 'Q3', action: 'answer', isCorrect: true, timestamp: '2026-12-05T11:00:00.000Z' },
    { id: 'h7', questionId: 'OTHER-Q1', action: 'answer', isCorrect: false, timestamp: '2026-12-05T12:00:00.000Z' } // 非当前题库忽略
  ];

  const rows = buildPersonalWrongRanking({ history, questions });
  assert.deepEqual(rows.map(r => r.questionId), ['Q2', 'Q1']);
  assert.equal(rows[0].errorCount, 2);
  assert.equal(rows[0].totalAttempts, 2);
  assert.equal(rows[0].errorRate, 100);
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[0].scope, 'personal');
  assert.equal('userCount' in rows[0], false);
  assert.equal(rows[1].errorCount, 1);
  assert.equal(rows[1].totalAttempts, 2);
  assert.equal(rows[1].errorRate, 50);
  assert.equal(rows[1].questionTitle, '第一题题干');
  assert.equal(rows[1].rank, 2);
});

test('个人易错榜在非私有题库统计错选项分布（支持 wrongOptionTexts 与 userAnswer 字母回退）', () => {
  const questions = [
    { id: 'Q1', question: '多选题', category: '第一章', options: [' 苹果 ', '香蕉', '橘子', '西瓜'] },
    { id: 'Q2', question: '单选题', category: '第一章', options: ['选项1', '选项2'] }
  ];
  const history = [
    { id: '1', questionId: 'Q1', action: 'answer', isCorrect: false, wrongOptionTexts: ['苹果', '橘子'], userAnswer: 'BD' },
    { id: '2', questionId: 'Q1', action: 'answer', isCorrect: false, wrongOptionTexts: ['苹果'] },
    { id: '3', questionId: 'Q2', action: 'answer', isCorrect: false, userAnswer: 'b' },
    { id: '4', questionId: 'Q2', action: 'answer', isCorrect: false, userAnswer: 'FZ' } // 超出选项范围或无效字母不计入
  ];

  const rows = buildPersonalWrongRanking({ history, questions, isPrivate: false });
  assert.deepEqual(rows[0].optionStats, { A: 2, C: 1 });
  assert.deepEqual(rows[1].optionStats, { B: 1 });
});

test('个人易错榜私有题库模式不泄漏题干与选项统计', () => {
  const questions = [
    { id: 'PRV-1-Q1', question: '机密题干', category: '私有章节', options: ['A', 'B'] }
  ];
  const history = [
    { id: '1', questionId: 'PRV-1-Q1', action: 'answer', isCorrect: false, wrongOptionTexts: ['A'], userAnswer: 'A' }
  ];

  const rows = buildPersonalWrongRanking({ history, questions, isPrivate: true });
  assert.equal(rows.length, 1);
  assert.equal('questionTitle' in rows[0], false);
  assert.equal('optionStats' in rows[0], false);
  assert.equal(rows[0].category, '私有章节');
});

test('个人易错榜使用 wrongIds 兜底，仅在无历史错题记录时补 1 次', () => {
  const questions = [
    { id: 'Q1', question: '历史有错题', category: '一' },
    { id: 'Q2', question: '历史曾答对但仍在错题本', category: '一' },
    { id: 'Q3', question: '无历史记录仅在错题本', category: '二' }
  ];
  const history = [
    { id: '1', questionId: 'Q1', action: 'answer', isCorrect: false },
    { id: '2', questionId: 'Q1', action: 'answer', isCorrect: false },
    { id: '3', questionId: 'Q2', action: 'answer', isCorrect: true }
  ];

  const rows = buildPersonalWrongRanking({
    history,
    wrongIds: new Set(['Q1', 'Q2', 'Q3', 'UNKNOWN']),
    questions
  });

  assert.deepEqual(rows.map(r => [r.questionId, r.errorCount, r.totalAttempts, r.errorRate]), [
    ['Q1', 2, 2, 100],
    ['Q2', 1, 1, 100],
    ['Q3', 1, 1, 100]
  ]);
});

test('全站多选题选项统计可从历史错误选项组合还原错选与漏选次数',()=>{
  const stats=getMultipleOptionErrorStats({
    AB:2,   // 错选 B，漏选 C、D
    AC:3,   // 漏选 D
    BCD:4,  // 错选 B，漏选 A
    ACD:9,  // 正确组合不会出现在错误选项统计中；即使有也不应产生错误
    Unknown:7,
    '忘记了':5
  },[0,2,3],4);
  assert.deepEqual(stats,{
    wrongOptionCounts:{B:6},
    missedOptionCounts:{C:2,D:5,A:4}
  });
});

test('多选题选项统计忽略超出选项数量的字母与无效计数',()=>{
  assert.deepEqual(getMultipleOptionErrorStats({AZ:2,AB:-1,ABC:'bad'},[0],4),{
    wrongOptionCounts:{B:2},
    missedOptionCounts:{}
  });
});
