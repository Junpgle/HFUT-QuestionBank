import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStudyFeedbackPath,
  resolveFeedbackPagePath,
  describeFeedbackPagePath,
} from './feedbackPageContext.js';
import { validateFeedbackInput } from './feedbackContract.js';

test('buildStudyFeedbackPath maps study views and sanitizes private/custom banks', () => {
  assert.equal(buildStudyFeedbackPath({ inSquare: true }), '#/square');
  assert.equal(buildStudyFeedbackPath({ showLoginScreen: true }), '#/login');
  assert.equal(buildStudyFeedbackPath({ selectedSubject: null }), '#/');
  assert.equal(
    buildStudyFeedbackPath({ selectedSubject: 'innovation', currentMode: 'quiz' }),
    '#/quiz?subject=innovation'
  );
  assert.equal(
    buildStudyFeedbackPath({ selectedSubject: 'private-secret-bank-id', currentMode: 'smart-learning' }),
    '#/smart-learning?subject=private'
  );
  assert.equal(
    buildStudyFeedbackPath({ selectedSubject: 'my-local-file', isCustomSubject: true, currentMode: 'memorize' }),
    '#/memorize?subject=custom'
  );
  assert.equal(
    buildStudyFeedbackPath({ selectedSubject: 'maogai', currentMode: 'unknown-mode' }),
    '#/dashboard?subject=maogai'
  );
});

test('resolveFeedbackPagePath prefers active study path only when pathname is /', () => {
  assert.equal(resolveFeedbackPagePath('/', '#/quiz?subject=innovation'), '#/quiz?subject=innovation');
  assert.equal(resolveFeedbackPagePath('/report', '#/quiz?subject=innovation'), '#/report');
  assert.equal(resolveFeedbackPagePath('/account', ''), '#/account');
  assert.equal(resolveFeedbackPagePath('/', ''), '#/');
});

test('describeFeedbackPagePath returns concise Chinese labels', () => {
  assert.equal(describeFeedbackPagePath('#/'), '首页（选择科目）');
  assert.equal(describeFeedbackPagePath('#/square'), '题库广场');
  assert.equal(describeFeedbackPagePath('#/quiz?subject=innovation'), '刷题练习 · innovation');
  assert.equal(describeFeedbackPagePath('#/smart-learning?subject=private'), '智能学习 · 私有题库');
  assert.equal(describeFeedbackPagePath('#/memorize?subject=custom'), '背题模式 · 自定义题库');
  assert.equal(describeFeedbackPagePath('#/account'), '账号与数据');
});

test('all generated paths pass validateFeedbackInput contract', () => {
  const samples = [
    buildStudyFeedbackPath({ inSquare: true }),
    buildStudyFeedbackPath({ showLoginScreen: true }),
    buildStudyFeedbackPath({ selectedSubject: null }),
    buildStudyFeedbackPath({ selectedSubject: 'hgdmy-mayuan', currentMode: 'smart-learning' }),
    buildStudyFeedbackPath({ selectedSubject: 'private-abc-123', currentMode: 'browse' }),
    buildStudyFeedbackPath({ selectedSubject: 'custom-题库名', isCustomSubject: true, currentMode: 'ranking' }),
    resolveFeedbackPagePath('/report', ''),
    resolveFeedbackPagePath('/privacy', ''),
  ];
  for (const pagePath of samples) {
    const validated = validateFeedbackInput({
      type: 'bug',
      title: '测试反馈路径格式',
      description: '验证生成的页面路径符合后端校验规范，不会出现非法字符。',
      pagePath,
      publishConsent: true,
    });
    assert.ok(validated, `expected valid pagePath: ${pagePath}`);
    assert.equal(validated.pagePath, pagePath);
  }
});
