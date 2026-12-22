import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferSessionSubjectId,
  normalizeLastSession,
  resolveLastSessionQuestions,
  shouldPersistSession,
} from './lastSession.js';

test('normalizeLastSession compresses full questions array into questionIds', () => {
  const normalized = normalizeLastSession({
    subjectId: 'innovation',
    mode: 'quiz',
    questions: [
      { id: 'INNO-1', question: '题干1', options: ['A', 'B'], rawAnswer: [0] },
      { id: 'INNO-2', question: '题干2', options: ['C', 'D'], rawAnswer: [1] },
    ],
    currentIndex: 1,
    answerResults: { 'INNO-1': 'correct' },
    selectedByQuestion: { 'INNO-1': [0] },
    elapsedMs: 12000,
    updatedAt: 1_700_000_000_000,
  }, 'innovation');

  assert.ok(normalized);
  assert.deepEqual(normalized.questionIds, ['INNO-1', 'INNO-2']);
  assert.equal('questions' in normalized, false);
  assert.equal(normalized.currentIndex, 1);
  assert.deepEqual(normalized.answerResults, { 'INNO-1': 'correct' });
  assert.equal(normalized.elapsedMs, 12000);
});

test('normalizeLastSession accepts lightweight questionIds snapshot and infers subjectId', () => {
  const raw = {
    mode: 'mistakes',
    questionIds: ['MG-1', 'MG-2'],
    currentIndex: 0,
    answerResults: {},
  };
  assert.equal(inferSessionSubjectId(raw), 'maogai');
  const normalized = normalizeLastSession(raw);
  assert.ok(normalized);
  assert.equal(normalized.subjectId, 'maogai');
  assert.deepEqual(normalized.questionIds, ['MG-1', 'MG-2']);
});

test('normalizeLastSession rejects private, empty, or out-of-bounds sessions', () => {
  assert.equal(normalizeLastSession({
    subjectId: 'private-abc',
    mode: 'quiz',
    questionIds: ['PRV-abc-Q1'],
    currentIndex: 0,
  }), null);

  assert.equal(normalizeLastSession({
    subjectId: 'innovation',
    mode: 'quiz',
    questionIds: [],
    currentIndex: 0,
  }, 'innovation'), null);

  assert.equal(normalizeLastSession({
    subjectId: 'innovation',
    mode: 'quiz',
    questionIds: ['INNO-1'],
    currentIndex: 1,
  }, 'innovation'), null);
});

test('resolveLastSessionQuestions restores live questions and adjusts index for missing items', () => {
  const bank = {
    1: [{ id: 'Q1', question: 'one' }, { id: 'Q3', question: 'three' }],
    2: [{ id: 'Q4', question: 'four' }],
  };
  const resolved = resolveLastSessionQuestions({
    subjectId: 'innovation',
    questionIds: ['Q1', 'Q2-MISSING', 'Q3', 'Q4'],
    currentIndex: 2,
  }, bank);

  assert.ok(resolved);
  assert.deepEqual(resolved.questions.map((q) => q.id), ['Q1', 'Q3', 'Q4']);
  assert.equal(resolved.currentIndex, 1);

  const clamped = resolveLastSessionQuestions({
    subjectId: 'innovation',
    questionIds: ['Q1', 'Q2-MISSING', 'Q3'],
    currentIndex: 1,
  }, bank);
  assert.ok(clamped);
  assert.deepEqual(clamped.questions.map((q) => q.id), ['Q1', 'Q3']);
  assert.equal(clamped.currentIndex, 1);

  assert.equal(resolveLastSessionQuestions({
    subjectId: 'innovation',
    questionIds: ['MISSING'],
    currentIndex: 0,
  }, bank), null);
});

test('shouldPersistSession supports questionIds and full questions arrays', () => {
  assert.equal(shouldPersistSession({
    mode: 'quiz',
    questionIds: ['Q1', 'Q2'],
    currentIndex: 1,
    answerResults: { Q1: 'correct', Q2: 'wrong' },
  }), false);

  assert.equal(shouldPersistSession({
    mode: 'quiz',
    questionIds: ['Q1', 'Q2'],
    currentIndex: 1,
    answerResults: { Q1: 'correct' },
  }), true);

  assert.equal(shouldPersistSession({
    mode: 'memorize',
    questions: [{ id: 'Q1' }],
    currentIndex: 0,
    answerResults: { Q1: 'correct' },
  }), true);
});
