// 首页入口卡片与全局 Tab 使用同一套双向共享容器转场。
export function navigateStudyPage(navigate, destination, options = {}) {
  const update = () => navigate(destination, { ...options, flushSync: true });
  if (!document.startViewTransition || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
}
export function legacySquareDestination(search) {
  const params = new URLSearchParams(search);
  if (params.get('import') === 'extension' || params.get('view') !== 'bank-square') return null;
  params.delete('view');
  const query = params.toString();
  return '/square' + (query ? '?' + query : '');
}
