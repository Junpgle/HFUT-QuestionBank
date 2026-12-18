import test from 'node:test';
import assert from 'node:assert/strict';
import { getStudyScrollViewKey, resolveStudyScrollAction } from './studyScroll.js';

function viewKey(overrides = {}) {
  return getStudyScrollViewKey({
    active: true,
    inSquare: false,
    showLoginScreen: false,
    hasUser: true,
    hydrated: true,
    selectedSubject: null,
    hasActiveQuizSession: false,
    currentMode: 'dashboard',
    ...overrides,
  });
}

test('getStudyScrollViewKey returns null when inactive, in square, unhydrated, or showing login screen', () => {
  assert.equal(viewKey({ active: false }), null);
  assert.equal(viewKey({ inSquare: true }), null);
  assert.equal(viewKey({ hydrated: false }), null);
  assert.equal(viewKey({ hasUser: false, showLoginScreen: true }), null);
  assert.equal(viewKey({ hasUser: false, showLoginScreen: false }), 'home');
});

test('getStudyScrollViewKey distinguishes home and subject modes', () => {
  assert.equal(viewKey(), 'home');
  assert.equal(viewKey({ selectedSubject: 'innovation' }), 'subject:innovation:dashboard');
  assert.equal(viewKey({ selectedSubject: 'innovation', currentMode: 'ranking' }), 'subject:innovation:ranking');
  assert.equal(viewKey({ selectedSubject: null, hasActiveQuizSession: true, currentMode: 'quiz' }), 'subject::quiz');
});

test('resolveStudyScrollAction scrolls to top when entering subject, switching subject, or switching mode', () => {
  assert.deepEqual(
    resolveStudyScrollAction('home', 'subject:innovation:dashboard', 420),
    { type: 'scroll-top', top: 0, enforceAfterRouteScroll: false }
  );
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:dashboard', 'subject:maogai:dashboard', 420),
    { type: 'scroll-top', top: 0, enforceAfterRouteScroll: false }
  );
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:dashboard', 'subject:innovation:ranking', 420),
    { type: 'scroll-top', top: 0, enforceAfterRouteScroll: false }
  );
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:ranking', 'subject:innovation:dashboard', 420),
    { type: 'scroll-top', top: 0, enforceAfterRouteScroll: false }
  );
});

test('resolveStudyScrollAction restores saved home scroll position when returning from subject', () => {
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:dashboard', 'home', 560),
    { type: 'restore-home', top: 560 }
  );
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:dashboard', 'home', -20),
    { type: 'restore-home', top: 0 }
  );
  assert.deepEqual(
    resolveStudyScrollAction('subject:innovation:dashboard', 'home', NaN),
    { type: 'restore-home', top: 0 }
  );
});

test('resolveStudyScrollAction handles cross-route transitions and unchanged views', () => {
  assert.deepEqual(resolveStudyScrollAction(null, 'home', 300), { type: 'none' });
  assert.deepEqual(
    resolveStudyScrollAction(null, 'subject:innovation:dashboard', 300),
    { type: 'scroll-top', top: 0, enforceAfterRouteScroll: true }
  );
  assert.deepEqual(resolveStudyScrollAction('home', 'home', 300), { type: 'none' });
  assert.deepEqual(resolveStudyScrollAction('home', null, 300), { type: 'none' });
});
