import test from 'node:test';
import assert from 'node:assert/strict';
import { legacySquareDestination } from './studyNavigation.js';
test('old bank-square URL preserves contribution and unrelated parameters', () => {
  assert.equal(legacySquareDestination('?view=bank-square'), '/square');
  assert.equal(legacySquareDestination('?view=bank-square&contribute=extension'), '/square?contribute=extension');
  assert.equal(legacySquareDestination('?view=bank-square&subject=custom-one&source=share'), '/square?subject=custom-one&source=share');
});
test('normal homepage and extension custom import are not redirected', () => {
  assert.equal(legacySquareDestination(''), null);
  assert.equal(legacySquareDestination('?login=1'), null);
  assert.equal(legacySquareDestination('?view=bank-square&import=extension'), null);
});
