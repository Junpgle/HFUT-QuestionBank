const parseSemver = (version) => {
  const cleaned = String(version || '').trim().replace(/^v/i, '');
  if (!/^\d+(\.\d+)*$/.test(cleaned)) return null;
  return cleaned.split('.').map((n) => Number.parseInt(n, 10));
};

/**
 * 判断远程版本号是否高于当前本地版本号
 */
export function isNewerVersion(remoteVersion, currentVersion) {
  const remote = String(remoteVersion || '').trim();
  const current = String(currentVersion || '').trim();
  if (!remote) return false;

  const rParts = parseSemver(remote);
  const cParts = parseSemver(current);
  if (rParts && cParts) {
    const len = Math.max(rParts.length, cParts.length);
    for (let i = 0; i < len; i += 1) {
      const r = rParts[i] || 0;
      const c = cParts[i] || 0;
      if (r > c) return true;
      if (r < c) return false;
    }
    return false;
  }

  return remote !== current;
}

export const REFRESH_PARAM = '__qbank_refresh';

// 仅清理本应用生成的网络缓存，不触碰 IndexedDB、localStorage 中的学习记录。
export function isAppCache(name, scope) {
  return (name.startsWith('workbox-precache-') && (!scope || name.endsWith(scope))) ||
    ['lazy-assets-cache', 'github-raw-cache', 'jsdelivr-cache', 'api-cache'].includes(name);
}

export function makeRefreshUrl(href, token) {
  const url = new URL(href);
  url.searchParams.set(REFRESH_PARAM, String(token));
  return url;
}

// 先验证网络，再等待注销与清理完成，最后进行带唯一参数的完整页面导航。
export async function performForcedRefresh({href, token, probe, unregister, clearCaches, invalidateBanks, navigate, reuseAssets=false}) {
  const url = makeRefreshUrl(href, token);
  const probeUrl = new URL(url);
  probeUrl.hash = '';
  await probe(probeUrl.href);
  // 刷新参数绕过 Workbox 的导航回退，带内容哈希的静态文件可沿用。
  // 加载错误页仍执行完整清理，以便修复损坏的缓存。
  if (!reuseAssets) {
    await unregister();
    await clearCaches();
    await invalidateBanks();
  }
  navigate(url.href);
}

let reloadTask = null;
export function forceAppReload({invalidateBanks = async () => {}, reuseAssets=false} = {}) {
  if (reloadTask) return reloadTask;
  const worker = navigator.serviceWorker;
  let scope;
  const task = performForcedRefresh({
    href: window.location.href,
    token: Date.now(),
    reuseAssets,
    probe: async url => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(url, {cache:'no-store', signal:controller.signal});
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
          throw new Error('无法获取最新网页，请稍后重试。');
        }
      } finally {
        clearTimeout(timeout);
      }
    },
    unregister: async () => {
      if (!worker) return;
      const registration = await worker.getRegistration(window.location.href);
      if (registration) {
        scope = registration.scope;
        // 不激活 waiting worker，避免旧版本抢先接管页面。
        await registration.unregister();
      }
    },
    clearCaches: async () => {
      if (!('caches' in window)) return;
      const names = await window.caches.keys();
      await Promise.all(names.filter(name => isAppCache(name, scope)).map(name => window.caches.delete(name)));
    },
    invalidateBanks,
    navigate: url => {
      try { localStorage.removeItem('app_version_checked_at'); } catch { /* 隐私模式 */ }
      window.location.replace(url);
    },
  });
  reloadTask = task;
  task.catch(() => { if (reloadTask === task) reloadTask = null; });
  return task;
}
