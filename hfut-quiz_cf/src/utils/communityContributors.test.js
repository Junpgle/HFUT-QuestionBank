import test from 'node:test';
import assert from 'node:assert/strict';
import { groupCommunityContributors, summarizeCommunityBanks } from './communityContributors.js';

test('groups community banks by their public attribution and aggregates counts', () => {
  const banks = [
    { id: 'a', name: '题库 A', contributor: 'Chordilyyy', questionCount: 249, file: 'a.json' },
    { id: 'b', name: '题库 B', contributor: 'Junpgle', questionCount: 988, file: 'b.json' },
    { id: 'c', name: '题库 C', contributor: 'Chordilyyy', questionCount: 161, file: 'c.json' },
  ];

  const groups = groupCommunityContributors(banks);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].displayName, 'Chordilyyy');
  assert.equal(groups[0].banks.length, 2);
  assert.equal(groups[0].questionCount, 410);
  assert.equal(groups[1].displayName, 'Junpgle');
  assert.equal(groups[1].questionCount, 988);
  assert.deepEqual(groups[0].banks.map(bank => bank.name), ['题库 A', '题库 C']);
});

test('summarizes community bank totals and counts distinct public names', () => {
  const summary = summarizeCommunityBanks([
    { contributor: '甲', questionCount: 12 },
    { contributor: '乙', questionCount: 20 },
    { contributor: '甲', questionCount: 8 },
  ]);

  assert.deepEqual(summary, { bankCount: 3, questionCount: 40, contributorCount: 2 });
});

test('does not invent contributors for anonymous or empty attribution', () => {
  const groups = groupCommunityContributors([
    { contributor: '匿名', questionCount: 10 },
    { contributor: 'Anonymous', questionCount: 20 },
    { contributor: '', questionCount: 30 },
    { questionCount: 40 },
  ]);
  assert.deepEqual(groups, []);
});
