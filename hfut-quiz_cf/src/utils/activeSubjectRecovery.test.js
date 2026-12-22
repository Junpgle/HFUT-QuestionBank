import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_SUBJECT_STORAGE_KEY,
  clearActiveSubject,
  readActiveSubject,
  saveActiveSubject,
} from './activeSubjectRecovery.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return map;
    },
  };
}

test('saves and reads active subject for matching user within TTL', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;
  saveActiveSubject('innovation', 42, storage, now);
  assert.equal(readActiveSubject('42', storage, now + 60_000), 'innovation');
  assert.equal(readActiveSubject(42, storage, now + 24 * 60 * 60 * 1000), 'innovation');
});

test('isolates active subject by user and supports guest mode', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;
  saveActiveSubject('maogai', 'user-1', storage, now);
  assert.equal(readActiveSubject('user-2', storage, now), null);
  assert.equal(readActiveSubject(null, storage, now), null);

  saveActiveSubject('maogai', null, storage, now);
  assert.equal(readActiveSubject(null, storage, now), 'maogai');
  assert.equal(readActiveSubject(undefined, storage, now), 'maogai');
  assert.equal(readActiveSubject('user-1', storage, now), null);
});

test('skips trial subjects and clears existing entry when saving empty or trial', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;
  saveActiveSubject('private-abc', 7, storage, now);
  assert.equal(readActiveSubject(7, storage, now), 'private-abc');

  saveActiveSubject('trial-abc', 7, storage, now);
  assert.equal(storage.getItem(ACTIVE_SUBJECT_STORAGE_KEY), null);
  assert.equal(readActiveSubject(7, storage, now), null);

  saveActiveSubject('innovation', 7, storage, now);
  saveActiveSubject('', 7, storage, now);
  assert.equal(storage.getItem(ACTIVE_SUBJECT_STORAGE_KEY), null);
});

test('expires entries older than 24 hours or with future/invalid timestamps', () => {
  const storage = createMemoryStorage();
  const now = 1_700_000_000_000;
  saveActiveSubject('innovation', 1, storage, now);
  assert.equal(readActiveSubject(1, storage, now + 24 * 60 * 60 * 1000 + 1), null);
  assert.equal(readActiveSubject(1, storage, now - 1), null);

  storage.setItem(ACTIVE_SUBJECT_STORAGE_KEY, JSON.stringify({
    subjectId: 'innovation',
    userId: '1',
    updatedAt: 'invalid',
  }));
  assert.equal(readActiveSubject(1, storage, now), null);
});

test('handles corrupted JSON, clearActiveSubject, and throwing storage safely', () => {
  const storage = createMemoryStorage();
  storage.setItem(ACTIVE_SUBJECT_STORAGE_KEY, '{broken');
  assert.equal(readActiveSubject(null, storage), null);

  clearActiveSubject(storage);
  assert.equal(storage.getItem(ACTIVE_SUBJECT_STORAGE_KEY), null);

  const brokenStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.doesNotThrow(() => saveActiveSubject('innovation', 1, brokenStorage));
  assert.doesNotThrow(() => clearActiveSubject(brokenStorage));
  assert.equal(readActiveSubject(1, brokenStorage), null);
});
