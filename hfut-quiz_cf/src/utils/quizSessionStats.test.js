import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeQuizSessionStats,
  formatAvgPace,
  formatQuizDuration
} from './quizSessionStats.js';

test('formatQuizDuration formats seconds, minutes, hours, and clamps invalid inputs', () => {
  assert.equal(formatQuizDuration(0), '00:00');
  assert.equal(formatQuizDuration(9), '00:09');
  assert.equal(formatQuizDuration(59.9), '00:59');
  assert.equal(formatQuizDuration(65), '01:05');
  assert.equal(formatQuizDuration(3599), '59:59');
  assert.equal(formatQuizDuration(3600), '1:00:00');
  assert.equal(formatQuizDuration(3912), '1:05:12');
  assert.equal(formatQuizDuration(-10), '00:00');
  assert.equal(formatQuizDuration(Number.NaN), '00:00');
});

test('computeQuizSessionStats summarizes answered counts and accuracy for current questions only', () => {
  const questions = [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }, { id: 'q4' }];

  assert.deepEqual(computeQuizSessionStats([], {}), {
    total: 0,
    correct: 0,
    wrong: 0,
    answered: 0,
    remaining: 0,
    accuracy: null
  });

  assert.deepEqual(
    computeQuizSessionStats(questions, { q1: 'correct', q2: 'wrong', q3: 'correct', other: 'wrong' }),
    {
      total: 4,
      correct: 2,
      wrong: 1,
      answered: 3,
      remaining: 1,
      accuracy: 67
    }
  );

  assert.equal(
    computeQuizSessionStats(questions, { q1: 'correct', q2: 'correct' }).accuracy,
    100
  );
  assert.equal(
    computeQuizSessionStats(questions, { q1: 'wrong', q2: 'wrong' }).accuracy,
    0
  );
});

test('formatAvgPace formats unanswered, sub-minute, and multi-minute average pace', () => {
  assert.equal(formatAvgPace(30, 0), '—');
  assert.equal(formatAvgPace(-5, 2), '—');
  assert.equal(formatAvgPace(0, 3), '0秒/题');
  assert.equal(formatAvgPace(45, 3), '15秒/题');
  assert.equal(formatAvgPace(150, 2), '1分15秒/题');
  assert.equal(formatAvgPace(120, 2), '1分00秒/题');
});
