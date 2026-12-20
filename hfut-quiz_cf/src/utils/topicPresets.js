// Built-in and per-subject local keyword topic presets for focused study.
const STORAGE_PREFIX = 'qbank_topic_presets_v1_';
export const MAX_CUSTOM_TOPIC_PRESETS = 30;

export const SEARCH_SCOPE_OPTIONS = [
  { value: 'all', label: '题干+选项+解析' },
  { value: 'stem_options', label: '仅题干+选项' },
  { value: 'stem', label: '仅题干' },
];

export const BUILTIN_TOPIC_PRESETS = [
  {
    id: 'builtin-meetings',
    name: '会议与决议',
    keyword: '全会 会议 十九大 二十大 十八届 十九届 二十届 全国人大 常委会 写入党章 写入宪法',
    searchScope: 'stem_options',
    builtin: true,
  },
  {
    id: 'builtin-years',
    name: '年份与战略目标',
    keyword: '2020 2027 2035 2049 2050 本世纪中叶 两步走 三步走 一百年',
    searchScope: 'stem_options',
    builtin: true,
  },
  {
    id: 'builtin-core',
    name: '根本/核心/首要/本质',
    keyword: '最本质 最大优势 首要任务 根本政治 根本原则 核心地位 第一动力 总目标 总抓手',
    searchScope: 'stem',
    builtin: true,
  },
  {
    id: 'builtin-numbers',
    name: '数字提法合集',
    keyword: '两个 三个 四个 五个 六个 十个 十四个 十三个',
    searchScope: 'stem_options',
    builtin: true,
  },
];

const VALID_SCOPES = new Set(['all', 'stem_options', 'stem']);

function storageKey(subjectId) {
  return `${STORAGE_PREFIX}${String(subjectId || '').trim()}`;
}

function normalizeScope(scope) {
  return VALID_SCOPES.has(scope) ? scope : 'all';
}

function normalizePreset(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim();
  const name = String(raw.name || '').trim();
  if (!id || !name) return null;
  const keyword = String(raw.keyword || '').trim();
  const searchScope = normalizeScope(raw.searchScope || raw.filters?.searchScope);
  const filters = raw.filters && typeof raw.filters === 'object'
    ? {
        lectureId: Number(raw.filters.lectureId) || 0,
        type: String(raw.filters.type || 'all'),
        includeAnswered: raw.filters.includeAnswered !== false,
        includeUnanswered: raw.filters.includeUnanswered !== false,
        onlyFavorites: Boolean(raw.filters.onlyFavorites),
        searchScope,
      }
    : null;
  const excludedIds = Array.isArray(raw.excludedIds)
    ? [...new Set(raw.excludedIds.map(item => String(item || '').trim()).filter(Boolean))]
    : [];
  return {
    id,
    name: name.slice(0, 32),
    keyword,
    searchScope,
    filters,
    excludedIds,
    updatedAt: Number(raw.updatedAt) || Date.now(),
    builtin: false,
  };
}

function writePresets(subjectId, presets, storage = globalThis.localStorage) {
  if (!subjectId || !storage) return false;
  try {
    storage.setItem(storageKey(subjectId), JSON.stringify(presets.slice(0, MAX_CUSTOM_TOPIC_PRESETS)));
    return true;
  } catch {
    return false;
  }
}

export function loadCustomTopicPresets(subjectId, storage = globalThis.localStorage) {
  if (!subjectId || !storage) return [];
  try {
    const raw = storage.getItem(storageKey(subjectId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizePreset).filter(Boolean).slice(0, MAX_CUSTOM_TOPIC_PRESETS);
  } catch {
    return [];
  }
}

export function saveCustomTopicPreset(subjectId, preset, storage = globalThis.localStorage) {
  if (!subjectId) return [];
  const existing = loadCustomTopicPresets(subjectId, storage);
  const name = String(preset?.name || '').trim().slice(0, 32);
  if (!name) return existing;
  const existingMatch = existing.find(item =>
    (preset?.id && item.id === preset.id) || item.name === name
  );
  const nextId = existingMatch?.id || String(preset?.id || '').trim() || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const normalized = normalizePreset({
    ...preset,
    id: nextId,
    name,
    updatedAt: Date.now(),
  });
  if (!normalized) return existing;
  const next = [
    normalized,
    ...existing.filter(item => item.id !== nextId && item.name !== name),
  ].slice(0, MAX_CUSTOM_TOPIC_PRESETS);
  writePresets(subjectId, next, storage);
  return next;
}

export function deleteCustomTopicPreset(subjectId, presetId, storage = globalThis.localStorage) {
  if (!subjectId) return [];
  const existing = loadCustomTopicPresets(subjectId, storage);
  const next = existing.filter(item => item.id !== presetId);
  writePresets(subjectId, next, storage);
  return next;
}
