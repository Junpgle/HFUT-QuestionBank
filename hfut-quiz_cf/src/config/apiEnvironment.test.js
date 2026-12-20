import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPreview, resolveApiBase } from './apiEnvironment.js';

test('official production hosts use same-origin API routes; local development keeps the Worker fallback', () => {
  assert.equal(isPreview(undefined, 'qbank.junpgle.me'), false);
  assert.equal(isPreview(undefined, 'qbank.junpgle.dev'), false);
  assert.equal(resolveApiBase(false, '', 'qbank.junpgle.me'), '/api');
  assert.equal(resolveApiBase(false, '', 'qbank.junpgle.dev'), '/api');
  assert.equal(resolveApiBase(false, '', 'cxcy.junpgle.me'), '/api');
  assert.equal(resolveApiBase(false, '', 'localhost'), 'https://worker.junpgle.me/api');
  assert.equal(resolveApiBase(false), 'https://worker.junpgle.me/api');
});

test('preview defaults to production API and supports an explicit staging API', () => {
  assert.equal(isPreview('true', 'localhost'), true);
  assert.equal(isPreview(undefined, 'pr-42.question-bank-456.pages.dev'), true);
  assert.equal(resolveApiBase(true), 'https://worker.junpgle.me/api');
  assert.equal(resolveApiBase(true, 'https://worker.junpgle.me/api'), 'https://worker.junpgle.me/api');
  assert.equal(resolveApiBase(true, 'http://test.example/api'), null);
  assert.equal(resolveApiBase(true, 'invalid'), null);
  assert.equal(resolveApiBase(true, 'https://staging.example/api/'), 'https://staging.example/api');
});
