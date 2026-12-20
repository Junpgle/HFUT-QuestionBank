import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILTIN_TOPIC_PRESETS,
  MAX_CUSTOM_TOPIC_PRESETS,
  loadCustomTopicPresets,
  saveCustomTopicPreset,
  deleteCustomTopicPreset,
} from './topicPresets.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: key => { map.delete(key); },
  };
}

test('built-in topic presets contain valid keyword definitions', () => {
  assert.ok(BUILTIN_TOPIC_PRESETS.length >= 4);
  for (const preset of BUILTIN_TOPIC_PRESETS) {
    assert.ok(preset.id);
    assert.ok(preset.name);
    assert.ok(preset.keyword.trim().length > 0);
    assert.ok(['all', 'stem_options', 'stem'].includes(preset.searchScope));
    assert.equal(preset.builtin, true);
  }
});

test('custom topic presets support save, update, delete and subject isolation', () => {
  const storage = createMemoryStorage();
  const savedA = saveCustomTopicPreset('private-1', {
    name: '会议搭配',
    keyword: '全会 人大',
    searchScope: 'stem_options',
    filters: { lectureId: 1, type: 'single', includeAnswered: true, includeUnanswered: false, onlyFavorites: false },
    excludedIds: ['q1', 'q1', 'q2'],
  }, storage);
  assert.equal(savedA.length, 1);
  assert.equal(savedA[0].name, '会议搭配');
  assert.deepEqual(savedA[0].excludedIds, ['q1', 'q2']);
  assert.equal(savedA[0].filters.searchScope, 'stem_options');
  assert.equal(loadCustomTopicPresets('private-2', storage).length, 0);

  // Saving same name updates existing entry and moves it to the top.
  saveCustomTopicPreset('private-1', { name: '年份目标', keyword: '2035 2027', searchScope: 'stem' }, storage);
  const updated = saveCustomTopicPreset('private-1', { name: '会议搭配', keyword: '十九大 二十大', searchScope: 'all' }, storage);
  assert.equal(updated.length, 2);
  assert.equal(updated[0].name, '会议搭配');
  assert.equal(updated[0].keyword, '十九大 二十大');
  assert.equal(updated[0].id, savedA[0].id);

  const afterDelete = deleteCustomTopicPreset('private-1', savedA[0].id, storage);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].name, '年份目标');
});

test('custom topic presets enforce limit and handle broken storage gracefully', () => {
  const storage = createMemoryStorage();
  for (let i = 0; i < MAX_CUSTOM_TOPIC_PRESETS + 5; i++) {
    saveCustomTopicPreset('sub-limit', { name: `预设${i}`, keyword: `词${i}` }, storage);
  }
  const loaded = loadCustomTopicPresets('sub-limit', storage);
  assert.equal(loaded.length, MAX_CUSTOM_TOPIC_PRESETS);
  assert.equal(loaded[0].name, `预设${MAX_CUSTOM_TOPIC_PRESETS + 4}`);

  const brokenStorage = {
    getItem: () => '{bad json',
    setItem: () => { throw new Error('quota exceeded'); },
  };
  assert.deepEqual(loadCustomTopicPresets('sub-broken', brokenStorage), []);
  assert.equal(saveCustomTopicPreset('sub-broken', { name: '测试', keyword: '关键词' }, brokenStorage).length, 1);
});
