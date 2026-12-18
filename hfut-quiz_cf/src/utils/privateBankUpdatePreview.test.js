import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyManualUpdateMappings,
  buildPreparedPrivateBankUpdate,
  buildPrivateBankUpdateReport,
  computeStemSimilarity,
  detectManualAnswerChanged,
  filterUpdatePreviewItems,
  formatQuestionAnswer,
  questionTypeLabel
} from './privateBankUpdatePreview.js';

test('buildPrivateBankUpdateReport groups every match status and excludes merged IDs from unmatched old rows', () => {
  const oldSummary = {
    questionCount: 6,
    questions: [
      { id: 'PRV-b-Q1', type: 'single', category: '第一章', lectureId: 1 },
      { id: 'PRV-b-Q2', type: 'multiple', category: '第一章', lectureId: 1 },
      { id: 'PRV-b-Q3', type: 'single', category: '第二章', lectureId: 2 },
      { id: 'PRV-b-Q4', type: 'single', category: '第二章', lectureId: 2 },
      { id: 'PRV-b-Q5', type: 'judgment', category: '第三章', lectureId: 3 },
      { id: 'PRV-b-Q6', type: 'fill', category: '第三章', lectureId: 3 }
    ]
  };

  const questions = [
    {
      id: 'PRV-b-Q1',
      type: 'single',
      category: '第一章',
      question: '完全匹配的单选题',
      options: ['对', '错'],
      rawAnswer: [0],
      explanation: '解析1'
    },
    {
      id: 'PRV-b-Q2',
      type: 'multiple',
      category: '第一章',
      question: '答案修订的多选题',
      options: ['A项', 'B项', 'C项'],
      rawAnswer: [0, 2],
      explanation: '解析2'
    },
    {
      id: 'PRV-b-Q3',
      type: 'single',
      category: '第二章',
      question: '合并重复题的主题目',
      options: ['一', '二'],
      rawAnswer: [1],
      explanation: ''
    },
    {
      id: 'PRV-b-Q99',
      type: 'big',
      category: '第四章（新）',
      question: '新增简答题',
      options: ['参考要点'],
      rawAnswer: [],
      explanation: ''
    },
    {
      id: 'PRV-b-Q100',
      type: 'single',
      category: '第二章',
      question: '存在歧义的题目',
      options: ['甲', '乙'],
      rawAnswer: [0],
      explanation: ''
    },
    {
      id: 'PRV-b-Q101',
      type: 'single',
      category: '第二章',
      question: '',
      options: ['甲', '乙'],
      rawAnswer: [0],
      explanation: ''
    }
  ];

  const matches = [
    { previousId: 'PRV-b-Q1', mergedPreviousIds: [], status: 'matched', answerChanged: false },
    { previousId: 'PRV-b-Q2', mergedPreviousIds: [], status: 'matched', answerChanged: true },
    { previousId: 'PRV-b-Q3', mergedPreviousIds: ['PRV-b-Q4'], status: 'matched', answerChanged: false },
    { previousId: null, mergedPreviousIds: [], status: 'new', answerChanged: false },
    { previousId: null, mergedPreviousIds: [], status: 'ambiguous', answerChanged: false },
    { previousId: null, mergedPreviousIds: [], status: 'unmatchable', answerChanged: false }
  ];

  const chapterResult = {
    mapping: [
      { fromId: 1, id: 1, name: '第一章', oldName: '第一章', reused: true, renamed: false },
      { fromId: 2, id: 2, name: '第二章', oldName: '第二章旧名', reused: true, renamed: true },
      { fromId: 4, id: 4, name: '第四章（新）', oldName: null, reused: false, renamed: false }
    ]
  };

  const report = buildPrivateBankUpdateReport({ oldSummary, questions, matches, chapterResult });

  assert.equal(report.oldQuestionCount, 6);
  assert.equal(report.newQuestionCount, 6);
  assert.equal(report.matchedSameAnswer, 2);
  assert.equal(report.matchedAnswerChanged, 1);
  assert.equal(report.migratableCount, 3);
  assert.equal(report.newQuestions, 1);
  assert.equal(report.mergedDuplicateQuestions, 1);
  assert.equal(report.ambiguousCount, 1);
  assert.equal(report.unmatchableCount, 1);
  assert.equal(report.removedQuestions, 2);
  assert.equal(report.renamedChapters, 1);
  assert.equal(report.newChapters, 1);

  assert.deepEqual(report.matchedSameAnswerRows.map(r => r.nextId), ['PRV-b-Q1', 'PRV-b-Q3']);
  assert.deepEqual(report.answerChangedRows.map(r => r.nextId), ['PRV-b-Q2']);
  assert.deepEqual(report.mergedDuplicateRows.map(r => r.mergedPreviousIds), [['PRV-b-Q4']]);
  assert.deepEqual(report.newQuestionRows.map(r => r.nextId), ['PRV-b-Q99']);
  assert.deepEqual(report.blockingRows.map(r => r.status), ['ambiguous', 'unmatchable']);
  // Q4 was merged into Q3, so only Q5 and Q6 are unmatched old questions.
  assert.deepEqual(report.unmatchedOldRows, [
    { oldNumber: 5, oldId: 'PRV-b-Q5', type: 'judgment', category: '第三章', lectureId: 3 },
    { oldNumber: 6, oldId: 'PRV-b-Q6', type: 'fill', category: '第三章', lectureId: 3 }
  ]);
});

test('formatQuestionAnswer and questionTypeLabel handle all question types', () => {
  assert.equal(questionTypeLabel('single'), '单选');
  assert.equal(questionTypeLabel('multiple'), '多选');
  assert.equal(questionTypeLabel('judgment'), '判断');
  assert.equal(questionTypeLabel('fill'), '填空');
  assert.equal(questionTypeLabel('big'), '简答');

  assert.equal(
    formatQuestionAnswer({ type: 'single', options: ['甲', '乙'], rawAnswer: [1] }),
    'B. 乙'
  );
  assert.equal(
    formatQuestionAnswer({ type: 'multiple', options: ['一', '二', '三'], rawAnswer: [0, 2] }),
    'A. 一；C. 三'
  );
  assert.equal(
    formatQuestionAnswer({ type: 'judgment', options: ['正确', '错误'], rawAnswer: [0] }),
    '正确'
  );
  assert.equal(
    formatQuestionAnswer({ type: 'fill', options: ['实事求是'], rawAnswer: [] }),
    '实事求是'
  );
  assert.equal(
    formatQuestionAnswer({ type: 'big', options: ['简答要点'], rawAnswer: [] }),
    '简答要点'
  );
  assert.equal(formatQuestionAnswer({ type: 'fill', options: [], rawAnswer: [] }), '未提供答案');
});

test('filterUpdatePreviewItems filters by number, ID, chapter, type label, and stem', () => {
  const items = [
    {
      number: 12,
      previousId: 'PRV-x-Q12',
      nextId: 'PRV-x-Q12',
      mergedPreviousIds: ['PRV-x-Q88'],
      category: '导论',
      type: 'single',
      stem: '马克思主义中国化时代化的理论成果',
      options: ['毛泽东思想', '其他']
    },
    {
      oldNumber: 5,
      oldId: 'PRV-x-Q5',
      category: '第三章',
      type: 'judgment',
      stem: ''
    }
  ];

  assert.equal(filterUpdatePreviewItems(items, '').length, 2);
  assert.equal(filterUpdatePreviewItems(items, '第12题')[0].number, 12);
  assert.equal(filterUpdatePreviewItems(items, 'prv-x-q88')[0].number, 12);
  assert.equal(filterUpdatePreviewItems(items, '理论成果')[0].number, 12);
  assert.equal(filterUpdatePreviewItems(items, '第三章')[0].oldId, 'PRV-x-Q5');
  assert.equal(filterUpdatePreviewItems(items, '判断')[0].oldId, 'PRV-x-Q5');
  assert.equal(filterUpdatePreviewItems(items, '旧第5题')[0].oldId, 'PRV-x-Q5');
});

test('applyManualUpdateMappings and buildPreparedPrivateBankUpdate pair unmatched questions without mutating basePrepared', () => {
  const bankId = 'bank1';
  const oldSummary = {
    questionCount: 3,
    questionIds: ['PRV-bank1-Q1', 'PRV-bank1-Q2', 'PRV-bank1-Q3'],
    questionAliases: [{ fromId: 'PRV-bank1-Q9', toId: 'PRV-bank1-Q2' }],
    chapters: [{ id: 1, name: '第一章' }],
    questions: [
      { id: 'PRV-bank1-Q1', type: 'single', category: '第一章', lectureId: 1, answerChangedAtVersion: 2 },
      { id: 'PRV-bank1-Q2', type: 'single', category: '第一章', lectureId: 1, answerChangedAtVersion: 3 },
      { id: 'PRV-bank1-Q3', type: 'judgment', category: '第一章', lectureId: 1, answerChangedAtVersion: 1 }
    ]
  };
  const basePrepared = {
    metadata: { name: '测试题库' },
    payload: {
      schemaVersion: 1,
      lectures: [{ id: 1, name: '第一章' }],
      questions: [
        { id: 'PRV-bank1-Q101', type: 'single', lectureId: 1, category: '第一章', question: '旧题1', options: ['A', 'B'], rawAnswer: [0], explanation: '' },
        { id: 'PRV-bank1-Q102', type: 'single', lectureId: 1, category: '第一章', question: '改写题干的旧题2', options: ['新A', '新B'], rawAnswer: [1], explanation: '' },
        { id: 'PRV-bank1-Q103', type: 'judgment', lectureId: 1, category: '第一章', question: '改写题干的旧题3', options: ['正确', '错误'], rawAnswer: [0], explanation: '' },
        { id: 'PRV-bank1-Q104', type: 'fill', lectureId: 1, category: '第一章', question: '真正新增', options: ['答案'], rawAnswer: [], explanation: '' }
      ],
      questionAliases: []
    }
  };
  const baseMatches = [
    { previousId: 'PRV-bank1-Q1', mergedPreviousIds: [], status: 'matched', answerChanged: false, previousLectureId: 1, previousAnswerChangedAtVersion: 2 },
    { previousId: null, mergedPreviousIds: [], status: 'new', answerChanged: false, previousLectureId: null, previousAnswerChangedAtVersion: 1 },
    { previousId: null, mergedPreviousIds: [], status: 'new', answerChanged: false, previousLectureId: null, previousAnswerChangedAtVersion: 1 },
    { previousId: null, mergedPreviousIds: [], status: 'new', answerChanged: false, previousLectureId: null, previousAnswerChangedAtVersion: 1 }
  ];

  const effectiveMatches = applyManualUpdateMappings(baseMatches, oldSummary, [
    { newIndex: 1, oldId: 'PRV-bank1-Q2', answerChanged: false },
    { newIndex: 2, oldId: 'PRV-bank1-Q3', answerChanged: true }
  ]);

  let seq = 500;
  const { prepared, report } = buildPreparedPrivateBankUpdate({
    bankId,
    version: 4,
    oldSummary,
    basePrepared,
    matches: effectiveMatches,
    createFreshId: () => `PRV-${bankId}-Q${++seq}`
  });

  // basePrepared must stay untouched so undoing manual mappings works cleanly.
  assert.equal(basePrepared.payload.questions[1].id, 'PRV-bank1-Q102');

  assert.equal(prepared.payload.questions[0].id, 'PRV-bank1-Q1');
  assert.equal(prepared.payload.questions[1].id, 'PRV-bank1-Q2');
  assert.equal(prepared.payload.questions[1].answerChangedAtVersion, 3);
  assert.equal(prepared.payload.questions[2].id, 'PRV-bank1-Q3');
  assert.equal(prepared.payload.questions[2].answerChangedAtVersion, 4);
  assert.equal(prepared.payload.questions[3].id, 'PRV-bank1-Q501');
  assert.deepEqual(prepared.payload.questionAliases, [{ fromId: 'PRV-bank1-Q9', toId: 'PRV-bank1-Q2' }]);

  assert.equal(report.matchedSameAnswer, 2);
  assert.equal(report.matchedAnswerChanged, 1);
  assert.equal(report.migratableCount, 3);
  assert.equal(report.manualCount, 2);
  assert.equal(report.newQuestions, 1);
  assert.equal(report.removedQuestions, 0);
  assert.equal(report.unmatchedOldRows.length, 0);
  assert.deepEqual(report.newQuestionRows.map(r => r.incomingIndex), [3]);
  assert.deepEqual(report.manualMatchedRows.map(r => r.previousId), ['PRV-bank1-Q2', 'PRV-bank1-Q3']);

  assert.throws(
    () => applyManualUpdateMappings(baseMatches, oldSummary, [{ newIndex: 1, oldId: 'PRV-bank1-Q1', answerChanged: false }]),
    /已参与迁移/
  );
  assert.throws(
    () => applyManualUpdateMappings(baseMatches, oldSummary, [
      { newIndex: 1, oldId: 'PRV-bank1-Q2', answerChanged: false },
      { newIndex: 2, oldId: 'PRV-bank1-Q2', answerChanged: false }
    ]),
    /不能重复指定/
  );
  assert.throws(
    () => applyManualUpdateMappings(baseMatches, oldSummary, [{ newIndex: 0, oldId: 'PRV-bank1-Q2', answerChanged: false }]),
    /已被匹配/
  );
});

test('computeStemSimilarity and detectManualAnswerChanged assist manual pairing', () => {
  assert.equal(computeStemSimilarity('中国特色社会主义进入新时代', '中国特色社会主义进入新时代！'), 1);
  assert.ok(computeStemSimilarity('中国特色社会主义最本质的特征是什么', '中国特色社会主义的本质特征是') > 0.4);
  assert.ok(computeStemSimilarity('完全无关的数学微积分题目', '中国特色社会主义最本质的特征') < 0.2);

  assert.equal(
    detectManualAnswerChanged(
      { type: 'single', options: ['甲', '乙'], rawAnswer: [0] },
      { type: 'single', options: ['乙', '甲'], rawAnswer: [1] }
    ),
    false
  );
  assert.equal(
    detectManualAnswerChanged(
      { type: 'single', options: ['甲', '乙'], rawAnswer: [0] },
      { type: 'single', options: ['甲', '乙'], rawAnswer: [1] }
    ),
    true
  );
  assert.equal(
    detectManualAnswerChanged(
      { type: 'single', options: ['正确', '错误'], rawAnswer: [0] },
      { type: 'judgment', options: ['正确', '错误'], rawAnswer: [0] }
    ),
    true
  );
});
