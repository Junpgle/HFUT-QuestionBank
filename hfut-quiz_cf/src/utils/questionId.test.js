import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDisplayQuestionId } from './questionId.js';

test('formatDisplayQuestionId hides private bank ID and keeps Q<num>', () => {
  assert.equal(formatDisplayQuestionId('PRV-dafd949c69664a0dbeb4ef50f6413f0b-Q967'), 'Q967');
  assert.equal(formatDisplayQuestionId('PRV-my-private-bank-1-Q12'), 'Q12');
  assert.equal(formatDisplayQuestionId('PRV-a0-Q1'), 'Q1');
  assert.equal(formatDisplayQuestionId('  PRV-dafd949c69664a0dbeb4ef50f6413f0b-Q5  '), 'Q5');
});

test('formatDisplayQuestionId preserves non-private and empty inputs', () => {
  assert.equal(formatDisplayQuestionId('HGD-XIGAI-Q123'), 'HGD-XIGAI-Q123');
  assert.equal(formatDisplayQuestionId('L1-42'), 'L1-42');
  assert.equal(formatDisplayQuestionId('MG-8'), 'MG-8');
  assert.equal(formatDisplayQuestionId('COMM-0123456789abcdef0123456789abcdef-Q9'), 'COMM-0123456789abcdef0123456789abcdef-Q9');
  assert.equal(formatDisplayQuestionId(''), '');
  assert.equal(formatDisplayQuestionId(null), '');
  assert.equal(formatDisplayQuestionId(undefined), '');
});
