import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseFillAnswer, gradeFill, getFillHint} from './fillAnswer.js';

test('Mickey 勘误：学习通同一空中的分号备选答案分别判分', () => {
  const bank = JSON.parse(readFileSync(new URL('../../public/community-561b4326195c4886864216cb2961efb9.json', import.meta.url), 'utf8'));
  const q = bank.find(q => q.id === 'COMM-561b4326195c4886864216cb2961efb9-Q195');
  assert.equal(q.options[0], '填空1：1978;一九七八');
  const blanks = parseFillAnswer(q.options[0], q.question);
  assert.deepEqual(blanks, [['1978', '一九七八']]);
  for (const answer of ['1978', '一九七八', '１９７８']) {
    assert.deepEqual(gradeFill([answer], blanks), {isCorrect:true, perBlank:[true]});
  }
  for (const answer of ['1979', '197', '1978;一九七八', '']) {
    assert.equal(gradeFill([answer], blanks).isCorrect, false);
  }
  assert.deepEqual(getFillHint(blanks, 2).hints, ['19']);
});

test('显式标签区分多空，支持中英文分号、斜杠和竖线备选答案', () => {
  const blanks = parseFillAnswer('填空1：甲;乙；填空2: 丙；丁/戊|己', '（）和（）');
  assert.deepEqual(blanks, [['甲','乙'], ['丙','丁','戊','己']]);
  assert.equal(gradeFill(['乙','己'], blanks).isCorrect, true);
  assert.equal(gradeFill(['乙',''], blanks).isCorrect, false);
  assert.equal(gradeFill(['甲','乙'], blanks).isCorrect, false);
});

test('无标签单空备选及无标签多空原有分隔规则', () => {
  assert.deepEqual(parseFillAnswer('甲；乙/丙|丁', '（）'), [['甲','乙','丙','丁']]);
  assert.deepEqual(parseFillAnswer('甲;乙', '___和___'), [['甲'], ['乙']]);
  assert.deepEqual(parseFillAnswer('甲/乙；丙|丁', '[填空1]和[填空2]'), [['甲','乙'],['丙','丁']]);
  assert.equal(gradeFill(['甲',''], parseFillAnswer('甲;乙','（）和（）')).isCorrect, false);
  assert.equal(gradeFill(['甲'], parseFillAnswer('甲;乙;丙','（）和（）')).isCorrect, false);
  assert.deepEqual(parseFillAnswer('填空1：甲；', '（）'), [['甲']]);
  assert.deepEqual(parseFillAnswer('', '（）'), [['']]);
});
