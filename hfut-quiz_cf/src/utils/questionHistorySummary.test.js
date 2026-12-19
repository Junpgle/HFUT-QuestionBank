import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuestionHistorySummary } from './questionHistorySummary.js';

test('returns null when question or id is missing', () => {
  assert.equal(buildQuestionHistorySummary(), null);
  assert.equal(buildQuestionHistorySummary({ question: {} }), null);
});

test('aggregates status, counts, latest time, mapping and masked private IDs', () => {
  const privateId = 'PRV-dafd949c69664a0dbeb4ef50f6413f0b-Q967';
  const oldPrivateId = 'PRV-dafd949c69664a0dbeb4ef50f6413f0b-Q12';
  const summary = buildQuestionHistorySummary({
    question: { id: privateId, masteryEligible: true },
    brushedIds: new Set([privateId]),
    memorizedIds: new Set(),
    masteredIds: new Set([privateId]),
    oldIds: [oldPrivateId],
    pair: { publicId: 'HGD-XIGAI-Q88', privateId },
    history: [
      { action: 'answer', questionId: oldPrivateId, isCorrect: false, timestamp: '2026-12-18T10:00:00Z' },
      { action: 'answer', questionId: privateId, isCorrect: true, objectiveCorrect: false, timestamp: '2026-12-19T05:31:36Z' },
      { action: 'answer', questionId: privateId, isCorrect: true, timestamp: '2026-12-19T04:00:00Z' },
      { action: 'favorite', questionId: privateId, isCorrect: true, timestamp: '2026-12-19T06:00:00Z' },
      { action: 'answer', questionId: 'OTHER-Q1', isCorrect: false, timestamp: '2026-12-19T07:00:00Z' },
      { action: 'answer', questionId: privateId, timestamp: 'invalid-date' },
    ],
  });

  assert.deepEqual(summary, {
    questionId: privateId,
    displayId: 'Q967',
    brushed: true,
    memorized: false,
    mastered: true,
    attemptCount: 4,
    correctCount: 1,
    wrongCount: 2,
    latestAt: Date.parse('2026-12-19T05:31:36Z'),
    mapping: {
      publicId: 'HGD-XIGAI-Q88',
      privateDisplayId: 'Q967',
    },
    oldDisplayIds: ['Q12'],
  });
});

test('marks mastered false when question is not masteryEligible', () => {
  const id = 'HGD-XIGAI-Q10';
  const summary = buildQuestionHistorySummary({
    question: { id, masteryEligible: false },
    brushedIds: new Set(),
    memorizedIds: new Set([id]),
    masteredIds: new Set([id]),
    history: [],
  });

  assert.equal(summary.displayId, 'HGD-XIGAI-Q10');
  assert.equal(summary.brushed, false);
  assert.equal(summary.memorized, true);
  assert.equal(summary.mastered, false);
  assert.equal(summary.attemptCount, 0);
  assert.equal(summary.correctCount, 0);
  assert.equal(summary.wrongCount, 0);
  assert.equal(summary.latestAt, null);
  assert.equal(summary.mapping, null);
  assert.deepEqual(summary.oldDisplayIds, []);
});
