import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPreview, resolveApiBase } from './apiEnvironment.js';
test('production API remains unchanged', () => {
  assert.equal(isPreview(undefined, 'qbank.junpgle.me'), false);
  assert.equal(resolveApiBase(false), 'https://worker.junpgle.me/api');
});
test('preview never falls back to production API', () => {
  assert.equal(isPreview('true', 'localhost'), true);
  assert.equal(isPreview(undefined, 'pr-42.question-bank-456.pages.dev'), true);
  assert.equal(resolveApiBase(true), null);
  assert.equal(resolveApiBase(true, 'https://worker.junpgle.me/api'), null);
  assert.equal(resolveApiBase(true, 'http://test.example/api'), null);
  assert.equal(resolveApiBase(true, 'https://staging.example/api/'), 'https://staging.example/api');
});
