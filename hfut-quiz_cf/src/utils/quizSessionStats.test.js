import test from 'node:test';
import assert from 'node:assert/strict';
import {
  QUIZ_IDLE_MS,
  computeQuizSessionStats,
  createQuizSessionClock,
  formatAvgPace,
  formatQuizDuration,
  normalizeQuizElapsedMs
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

test('normalizeQuizElapsedMs clamps invalid and negative values to zero', () => {
  assert.equal(normalizeQuizElapsedMs(undefined), 0);
  assert.equal(normalizeQuizElapsedMs(null), 0);
  assert.equal(normalizeQuizElapsedMs(-500), 0);
  assert.equal(normalizeQuizElapsedMs(Number.NaN), 0);
  assert.equal(normalizeQuizElapsedMs(12345.9), 12345);
});

test('createQuizSessionClock preserves resumed elapsedMs across active, visibility, pause, and reset', () => {
  const clock = createQuizSessionClock(90_000);
  assert.equal(clock.getElapsedMs(1_000), 90_000);
  assert.equal(clock.isPaused(), false);

  clock.setActive(true, 1_000);
  assert.equal(clock.getElapsedMs(11_000), 100_000);

  // Simulate tab hidden and later resumed
  clock.setVisible(false, 11_000);
  assert.equal(clock.getElapsedMs(25_000), 100_000);
  clock.setVisible(true, 25_000);
  assert.equal(clock.getElapsedMs(30_000), 105_000);

  // Simulate manual pause and resume
  assert.equal(clock.togglePause(30_000), true);
  assert.equal(clock.isPaused(), true);
  assert.equal(clock.getElapsedMs(45_000), 105_000);
  assert.equal(clock.togglePause(45_000), false);
  assert.equal(clock.getElapsedMs(60_000), 120_000);

  // Average pace after resuming 4 answered questions over 120s should be 30秒/题
  assert.equal(formatAvgPace(Math.floor(clock.getElapsedMs(60_000) / 1000), 4), '30秒/题');

  // Resetting for a new session clears prior duration and pause state
  clock.togglePause(60_000);
  clock.reset(0, 60_000);
  assert.equal(clock.isPaused(), false);
  assert.equal(clock.getElapsedMs(65_000), 5_000);
});

test('createQuizSessionClock pauses while reviewing answers and resumes on next question', () => {
  const clock = createQuizSessionClock(0);
  const transitions = [];
  const unsubscribe = clock.subscribe((state) => transitions.push(state));

  clock.setActive(true, 1_000);
  assert.equal(clock.getElapsedMs(11_000), 10_000);

  // User answers the question and reviews explanation: timer stops
  clock.setReviewing(true, 11_000);
  assert.equal(clock.getState().reviewing, true);
  assert.equal(clock.getState().running, false);
  assert.equal(clock.getElapsedMs(40_000), 10_000);

  // User moves to next unanswered question: timer resumes
  clock.setReviewing(false, 40_000);
  assert.equal(clock.getState().reviewing, false);
  assert.equal(clock.getState().running, true);
  assert.equal(clock.getElapsedMs(50_000), 20_000);

  // Manual pause is cleared when moving to next question, while activity alone does not unpause
  clock.setPaused(true, 50_000);
  assert.equal(clock.getState().paused, true);
  clock.recordActivity(55_000);
  assert.equal(clock.getState().paused, true);
  assert.equal(clock.getElapsedMs(60_000), 20_000);

  clock.setPaused(false, 60_000);
  assert.equal(clock.getState().paused, false);
  assert.equal(clock.getState().running, true);
  assert.equal(clock.getElapsedMs(70_000), 30_000);

  unsubscribe();
  assert.ok(transitions.length >= 4);
});

test('createQuizSessionClock stops counting after idle timeout and avoids phantom time on late activity', () => {
  assert.equal(QUIZ_IDLE_MS, 60_000);
  const clock = createQuizSessionClock(0, { idleMs: 60_000 });
  clock.setActive(true, 1_000);

  // User interacts at t=11_000 -> 10s elapsed so far
  clock.recordActivity(11_000);
  assert.equal(clock.getElapsedMs(11_000), 10_000);

  // User walks away / plays on phone until t=200_000.
  // Only up to lastActivityAt + idleMs (71_000) is counted (+60s = 70s total).
  assert.equal(clock.getElapsedMs(200_000), 70_000);
  assert.equal(clock.checkIdle(200_000), true);
  assert.equal(clock.getState().idle, true);
  assert.equal(clock.getState().running, false);

  // Late activity at t=300_000 must NOT retroactively add 200s-300s; it resumes from 70s.
  clock.recordActivity(300_000);
  assert.equal(clock.getState().idle, false);
  assert.equal(clock.getState().running, true);
  assert.equal(clock.getElapsedMs(300_000), 70_000);
  assert.equal(clock.getElapsedMs(315_000), 85_000);
});
