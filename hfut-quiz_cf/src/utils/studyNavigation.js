// 首页入口卡片与全局 Tab 使用同一套双向共享容器转场。
export function navigateStudyPage(navigate, destination, options = {}) {
  const update = () => navigate(destination, { ...options, flushSync: true });
  if (!document.startViewTransition || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  const root = document.documentElement;
  root.classList.add('qbank-tab-transition');
  try {
    const transition = document.startViewTransition(update);
    transition.ready.catch(() => {});
    transition.finished.catch(() => {}).finally(() => root.classList.remove('qbank-tab-transition'));
  } catch (error) {
    root.classList.remove('qbank-tab-transition');
    throw error;
  }
}
export function legacySquareDestination(search) {
  const params = new URLSearchParams(search);
  if (params.get('import') === 'extension' || params.get('view') !== 'bank-square') return null;
  params.delete('view');
  const query = params.toString();
  return '/square' + (query ? '?' + query : '');
}

/**
 * 仅在文档启动时调用。对未知或读取失败的存储采取保守策略：
 * 留在学习首页，不把可能有记录的游客误判为新用户。
 */
const STARTUP_PROGRESS_KEYS = new Set([
  'app_brushedIds', 'app_memorizedIds', 'app_masteredIds',
  'app_correctStreaks', 'app_wrongIds', 'app_favoriteIds',
  'app_history', 'app_custom_notes', 'custom_subjects_list', 'app_lastSession',
]);
function isStartupProgressKey(key) {
  return STARTUP_PROGRESS_KEYS.has(key) ||
    key.startsWith('app_lastSession_') ||
    key.startsWith('hf_study_time_v1:guest:');
}
function hasStartupContent(value) {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === 'object') return Object.keys(value).length > 0;
  return Boolean(value);
}
export async function startupIntroductionDestination({ hash, search = '', safeMode = false, storage, progressStore, smartStore }) {
  // 不接管共享链接、导入链接、其他页面或安全启动。
  if (safeMode || search || !['', '#', '#/'].includes(hash)) return null;
  try {
    if (storage.getItem('auth_token')) return null;
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !isStartupProgressKey(key)) continue;
      const raw = storage.getItem(key);
      if (raw !== null && hasStartupContent(JSON.parse(raw))) return null;
    }
    const keys = (await progressStore.keys()).filter(isStartupProgressKey);
    const records = await Promise.all(keys.map(key => progressStore.getItem(key)));
    if (records.some(hasStartupContent)) return null;
    const smartKeys = (await smartStore.keys()).filter(key => key.startsWith('guest:'));
    const smartRecords = await Promise.all(smartKeys.map(key => smartStore.getItem(key)));
    if (smartRecords.some(record => hasStartupContent(record?.events))) return null;
    return '/introduce';
  } catch {
    return null;
  }
}
