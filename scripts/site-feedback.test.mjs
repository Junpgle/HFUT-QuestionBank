import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFeedbackId, feedbackMarker, filterMaintainerReplies, formatFeedbackIssue, indentBlock, isFeedbackBotAuthor, latestReplyTimestamp, parseIssueNumberFromUrl } from './site-feedback.mjs';

test('indentBlock indents every line as plain code block', () => {
  assert.equal(indentBlock('line1\nline2'), '    line1\n    line2');
});

test('formatFeedbackIssue formats bug, feature, and other with safe blocks and marker', () => {
  const bug = formatFeedbackIssue({
    id: '11111111-2222-4333-8444-555555555555',
    type: 'bug',
    title: '按钮点击无效',
    description: '第一行 @admin <script>\n第二行说明',
    steps: '1. 打开首页\n2. 点击按钮',
    page_path: '#/square',
    environment: 'Qbank v6.20.0 · macOS / Chrome 130',
    contributor: '测试`用户',
  });
  assert.equal(bug.title, '[问题反馈] 按钮点击无效');
  assert.deepEqual(bug.labels, ['site-feedback', 'bug']);
  assert.match(bug.body, /公开署名：`测试用户`/);
  assert.match(bug.body, /提交页面：`#\/square`/);
  assert.match(bug.body, /    第一行 @admin <script>\n    第二行说明/);
  assert.match(bug.body, /### 复现步骤 \/ 预期结果/);
  assert.ok(bug.body.includes(feedbackMarker('11111111-2222-4333-8444-555555555555')));

  const feature = formatFeedbackIssue({
    id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    type: 'feature',
    title: '增加快捷键说明',
    description: '希望增加一个快捷键速查弹窗',
    steps: '',
    contributor: '匿名用户',
  });
  assert.equal(feature.title, '[功能建议] 增加快捷键说明');
  assert.deepEqual(feature.labels, ['site-feedback', 'enhancement']);
  assert.doesNotMatch(feature.body, /复现步骤/);

  const other = formatFeedbackIssue({
    id: '00000000-0000-4000-8000-000000000001',
    type: 'other',
    title: '整体体验建议',
    description: '页面很流畅，赞一个',
  });
  assert.equal(other.title, '[站内反馈] 整体体验建议');
  assert.deepEqual(other.labels, ['site-feedback', 'feedback']);
});

test('parseIssueNumberFromUrl extracts positive issue numbers safely', () => {
  assert.equal(parseIssueNumberFromUrl('https://github.com/Junpgle/HFUT-QuestionBank/issues/42'), 42);
  assert.equal(parseIssueNumberFromUrl('https://github.com/Junpgle/HFUT-QuestionBank/issues/123?foo=1\n'), 123);
  assert.equal(parseIssueNumberFromUrl('https://github.com/Junpgle/HFUT-QuestionBank/pull/42'), null);
  assert.equal(parseIssueNumberFromUrl('invalid'), null);
});

test('extractFeedbackId parses marker UUID safely', () => {
  const id = '11111111-2222-4333-8444-555555555555';
  assert.equal(extractFeedbackId(`说明\n\n<!-- qbank-feedback-id:${id} -->`), id);
  assert.equal(extractFeedbackId('<!-- qbank-feedback-id: not-a-uuid -->'), null);
  assert.equal(extractFeedbackId('no marker'), null);
});

test('filterMaintainerReplies keeps only non-bot maintainer comments sorted chronologically', () => {
  const replies = filterMaintainerReplies([
    { id: 3, author_association: 'NONE', user: { login: 'stranger', type: 'User' }, body: '路人评论', created_at: '2026-12-19T05:00:00Z' },
    { id: 4, author_association: 'OWNER', user: { login: 'bot[bot]', type: 'Bot' }, body: '机器人评论', created_at: '2026-12-19T05:01:00Z' },
    { id: 2, author_association: 'COLLABORATOR', user: { login: 'helper', type: 'User' }, body: '第二条维护者回复', created_at: '2026-12-19T05:05:00Z', updated_at: '2026-12-19T05:06:00Z' },
    { id: 1, author_association: 'OWNER', user: { login: 'Junpgle', type: 'User' }, body: '第一条回复', created_at: '2026-12-19T05:02:00Z' },
    { id: 5, author_association: 'OWNER', user: { login: 'Junpgle', type: 'User' }, body: '   ', created_at: '2026-12-19T05:07:00Z' },
  ]);
  assert.equal(replies.length, 2);
  assert.equal(replies[0].id, 1);
  assert.equal(replies[0].author, 'Junpgle');
  assert.equal(replies[1].id, 2);
  assert.equal(replies[1].updatedAt, '2026-12-19T05:06:00Z');
});

test('isFeedbackBotAuthor accepts only GitHub Actions bot logins', () => {
  assert.equal(isFeedbackBotAuthor('github-actions[bot]'), true);
  assert.equal(isFeedbackBotAuthor('app/github-actions'), true);
  assert.equal(isFeedbackBotAuthor('github-actions'), true);
  assert.equal(isFeedbackBotAuthor('Junpgle'), false);
  assert.equal(isFeedbackBotAuthor('random-user'), false);
  assert.equal(isFeedbackBotAuthor(''), false);
  assert.equal(isFeedbackBotAuthor(null), false);
});

test('latestReplyTimestamp detects edits on earlier replies', () => {
  const replies = [
    { id: 1, createdAt: '2026-12-19T05:00:00Z', updatedAt: '2026-12-19T09:30:00Z' },
    { id: 2, createdAt: '2026-12-19T06:00:00Z', updatedAt: '2026-12-19T06:00:00Z' },
  ];
  assert.equal(latestReplyTimestamp(replies), '2026-12-19T09:30:00Z');
  assert.equal(latestReplyTimestamp([]), null);
});
