import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isQbankPrPreviewOrigin } from './preview-origin.js';
test('allows only exact HTTPS Qbank PR preview aliases', () => {
  for (const origin of ['https://pr-1.question-bank-456.pages.dev','https://pr-123.question-bank-456.pages.dev']) assert.equal(isQbankPrPreviewOrigin(origin), true, origin);
  for (const origin of ['', null, 'http://pr-1.question-bank-456.pages.dev','https://pr-0.question-bank-456.pages.dev','https://pr-1.question-bank-456.pages.dev.evil.example','https://pr-1.question-bank-456.pages.dev:8080','https://pr-1.question-bank-456.pages.dev/','https://other.pages.dev','https://abc123.question-bank-456.pages.dev','https://pr-1.evil.pages.dev']) assert.equal(isQbankPrPreviewOrigin(origin), false, String(origin));
});
