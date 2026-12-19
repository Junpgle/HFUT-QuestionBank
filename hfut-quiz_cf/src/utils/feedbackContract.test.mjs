import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEEDBACK_TYPES,
  GITHUB_ISSUES_URL,
  GITHUB_NEW_ISSUE_URL,
  publicFeedbackText,
  validateFeedbackInput,
  validateFeedbackFieldErrors,
  collectFeedbackEnvironment,
  normalizeFeedbackReplies,
  parseStoredReplies,
} from './feedbackContract.js';

const validBase = () => ({
  type: 'bug',
  title: '答题页切换夜间模式闪烁',
  description: '在手机浏览器切换深色模式时，顶部导航栏会先白屏一下再变成深色。',
  steps: '打开首页，点击右上角切换主题，重复两次即可复现。',
  pagePath: '#/square?tab=all',
  environment: 'Qbank v6.20.0 · iOS / Safari 18 · 390x844',
  contributor: '测试同学',
  publishConsent: true,
});

test('exports expected GitHub URLs and feedback types', () => {
  assert.equal(GITHUB_ISSUES_URL, 'https://github.com/Junpgle/HFUT-QuestionBank/issues');
  assert.equal(GITHUB_NEW_ISSUE_URL, 'https://github.com/Junpgle/HFUT-QuestionBank/issues/new/choose');
  assert.deepEqual(FEEDBACK_TYPES, { bug: '问题反馈', feature: '功能建议', other: '其他反馈' });
});

test('validateFeedbackInput accepts valid feedback and normalizes empty contributor', () => {
  const result = validateFeedbackInput({ ...validBase(), contributor: '   ' });
  assert.ok(result);
  assert.equal(result.contributor, '匿名用户');
  assert.equal(result.type, 'bug');
  assert.equal(result.title, '答题页切换夜间模式闪烁');
});

test('publicFeedbackText blocks links, HTML, mentions, bidi, control chars, and phone numbers', () => {
  assert.equal(publicFeedbackText('正常中文和英文 text 123'), true);
  assert.equal(publicFeedbackText('包含 <script> 标签'), false);
  assert.equal(publicFeedbackText('请联系 @admin'), false);
  assert.equal(publicFeedbackText('访问 https://example.com'), false);
  assert.equal(publicFeedbackText('访问 www.example.com'), false);
  assert.equal(publicFeedbackText('图片 ![a](b)'), false);
  assert.equal(publicFeedbackText('电话 13812345678'), false);
  assert.equal(publicFeedbackText('包含\u202e倒序字符'), false);
  assert.equal(publicFeedbackText('包含\x00控制字符'), false);
});

test('validateFeedbackInput rejects invalid type, consent, length, pagePath, and contributor', () => {
  assert.equal(validateFeedbackInput({ ...validBase(), type: 'invalid' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), publishConsent: false }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), title: '短' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), description: '太短了' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), pagePath: 'https://evil.com' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), contributor: '12345678' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), contributor: 'bad@name' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), steps: '查看 https://a.com' }), null);
  assert.equal(validateFeedbackInput({ ...validBase(), environment: '13900001111' }), null);
});

test('validateFeedbackFieldErrors reports specific messages per field', () => {
  const errors = validateFeedbackFieldErrors({
    type: 'feature',
    title: '短',
    description: '',
    contributor: '123456789',
    publishConsent: false,
  });
  assert.ok(errors.title);
  assert.ok(errors.description);
  assert.ok(errors.contributor);
  assert.ok(errors.publishConsent);
  assert.equal(Object.keys(validateFeedbackFieldErrors(validBase())).length, 0);
});

test('collectFeedbackEnvironment returns compact non-sensitive version string', () => {
  const env = collectFeedbackEnvironment('6.20.0');
  assert.match(env, /Qbank v6\.20\.0/);
  assert.equal(publicFeedbackText(env), true);
});

test('normalizeFeedbackReplies validates, strips control chars, trims count and byte budget', () => {
  assert.equal(normalizeFeedbackReplies('not-array'), null);
  assert.equal(normalizeFeedbackReplies([{ id: 0, author: 'a', body: 'b', createdAt: '2026-01-01T00:00:00Z' }]), null);

  const normalized = normalizeFeedbackReplies([
    { id: 1, author: 'Junpgle\x00', body: '你好\r\n世界\x07', createdAt: '2026-12-19T05:00:00Z', updatedAt: '2026-12-19T05:05:00Z' },
    { id: 2, author: 'Junpgle', body: '   ', createdAt: '2026-12-19T05:06:00Z' },
  ]);
  assert.equal(normalized.length, 1);
  assert.deepEqual(normalized[0], {
    id: 1,
    author: 'Junpgle',
    body: '你好\n世界',
    createdAt: '2026-12-19T05:00:00Z',
    updatedAt: '2026-12-19T05:05:00Z',
  });

  // Trims oldest entries to keep at most 20 and stay under byte limit
  const many = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    author: 'Junpgle',
    body: '回复内容 '.repeat(250),
    createdAt: `2026-12-19T05:${String(i).padStart(2, '0')}:00Z`,
  }));
  const trimmed = normalizeFeedbackReplies(many);
  assert.ok(trimmed.length > 0 && trimmed.length <= 20);
  assert.ok(new TextEncoder().encode(JSON.stringify(trimmed)).length <= 24000);
  assert.equal(trimmed[trimmed.length - 1].id, 25);
});

test('parseStoredReplies returns empty array on malformed JSON', () => {
  assert.deepEqual(parseStoredReplies(''), []);
  assert.deepEqual(parseStoredReplies('{bad'), []);
  assert.deepEqual(parseStoredReplies('[{"id":7,"author":"Junpgle","body":"已修复","createdAt":"2026-12-19T05:00:00Z"}]'), [
    { id: 7, author: 'Junpgle', body: '已修复', createdAt: '2026-12-19T05:00:00Z' },
  ]);
});
