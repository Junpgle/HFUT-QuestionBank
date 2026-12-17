import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyCommitSubject,
  collectDirectCommits,
  renderDirectCommitsBlock,
  replaceDirectCommitsSection,
  previousReleaseTag
} from './enrich-release-notes.mjs';

test('classifies Conventional Commit types and keeps unknown Chinese subjects', () => {
  assert.equal(classifyCommitSubject('feat(ui): 新增快捷入口').category, '新功能');
  assert.equal(classifyCommitSubject('fix!: 修复关键错误').category, '问题修复');
  assert.equal(classifyCommitSubject('revert: restore previous behavior').category, '问题修复');
  assert.equal(classifyCommitSubject('style: 调整导航宽度').category, '界面与交互');
  assert.equal(classifyCommitSubject('perf(worker): reduce reads').category, '性能优化');
  assert.equal(classifyCommitSubject('docs: update guide').category, '文档更新');
  assert.equal(classifyCommitSubject('学习趋势柱状图改为蓝底绿层覆盖并统一圆角').category, '其他改动');
  assert.equal(classifyCommitSubject('security: harden worker').category, '其他改动');
});

test('includes only unique direct commits touching the frontend package', () => {
  const result = collectDirectCommits([
    {sha: 'a', subject: 'feat: direct', files: ['hfut-quiz_cf/src/App.jsx'], associatedPullRequests: []},
    {sha: 'b', subject: 'fix: from PR', files: ['hfut-quiz_cf/src/App.jsx'], associatedPullRequests: [{number: 244}]},
    {sha: 'c', subject: 'docs: backend only', files: ['hfut-backend/README.md'], associatedPullRequests: []},
    {sha: 'a', subject: 'feat: duplicate', files: ['hfut-quiz_cf/src/App.jsx'], associatedPullRequests: []}
  ]);
  assert.deepEqual(result.map(commit => commit.sha), ['a']);
});

test('renders direct commits under typed Chinese categories with links', () => {
  const block = renderDirectCommitsBlock('6.6.0', [
    {sha: '1234567890', subject: 'feat: 新功能', author: 'Junpgle', url: 'https://github.com/Junpgle/HFUT-QuestionBank/commit/1234567890'},
    {sha: 'abcdef1234', subject: '没有 Conventional 前缀的中文提交', author: 'Junpgle', url: 'https://github.com/Junpgle/HFUT-QuestionBank/commit/abcdef1234'}
  ]);
  assert.match(block, /### 直接提交/);
  assert.match(block, /#### 新功能/);
  assert.match(block, /#### 其他改动/);
  assert.match(block, /\[1234567\]\(https:\/\/github.com/);
});

test('inserts the block before Full Changelog and is idempotent', () => {
  const original = [
    '## 6.6.0 (2026-12-10)',
    '',
    "## What's Changed",
    '### 问题修复',
    '* fix(ui): example',
    '',
    '**Full Changelog**: https://example.invalid'
  ].join('\n');
  const commits = [{sha: '1234567890', subject: 'feat: direct change', url: 'https://example.invalid/commit'}];
  const once = replaceDirectCommitsSection(original, '6.6.0', commits);
  const twice = replaceDirectCommitsSection(once, '6.6.0', commits);
  assert.equal(twice, once);
  assert.ok(once.indexOf('### 直接提交') < once.indexOf('**Full Changelog**'));
  assert.equal((once.match(/feat: direct change/g) || []).length, 1);
});

test('removes stale sections without touching other release versions', () => {
  const oldVersion = replaceDirectCommitsSection('## 6.6.0 (date)\n\n**Full Changelog**: x', '6.6.0', [
    {sha: '1234567890', subject: 'feat: old direct', url: 'https://example.invalid'}
  ]);
  const withNextVersion = `## 6.7.0 (date)\n\n**Full Changelog**: y\n\n${oldVersion}`;
  const cleaned = replaceDirectCommitsSection(withNextVersion, '6.6.0', []);
  assert.doesNotMatch(cleaned, /feat: old direct/);
  assert.match(cleaned, /## 6.7.0/);
});

test('skips generated release bumps and changelog-only maintenance', () => {
  const commits = [
    {sha:'a', subject:'chore(main): release 6.14.0', files:['hfut-quiz_cf/package.json']},
    {sha:'b', subject:'docs: changelog maintenance', files:['hfut-quiz_cf/CHANGELOG.md']},
    {sha:'c', subject:'feat: actual change', files:['hfut-quiz_cf/src/App.jsx']}
  ];
  assert.deepEqual(collectDirectCommits(commits).map(c=>c.sha), ['c']);
});

test('keeps a footer-less historical section inside the right release', () => {
  const original = '## 6.14.0 (date)\n\nNo comparison footer\n\n## 6.13.3 (date)\n\n**Full Changelog**: older\n';
  const commits = [{sha:'1234567890',subject:'feat: direct',url:'https://example.invalid/commit'}];
  const result = replaceDirectCommitsSection(original,'6.14.0',commits);
  assert.ok(result.indexOf('feat: direct') < result.indexOf('## 6.13.3'));
  assert.equal(replaceDirectCommitsSection(result,'6.14.0',commits),result);
  assert.equal(replaceDirectCommitsSection(original,'6.14.0',[]),original);
});

test('selects the prior tag only from the matching published comparison', () => {
  assert.equal(previousReleaseTag('**Full Changelog**: https://github.com/a/b/compare/v6.13.3...v6.14.0','6.14.0'),'v6.13.3');
  assert.equal(previousReleaseTag('https://github.com/a/b/compare/v6.13.3...v6.14.0','6.15.0'),'');
});
