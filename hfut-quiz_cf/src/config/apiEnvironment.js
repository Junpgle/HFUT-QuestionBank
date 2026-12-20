const PRODUCTION_API = 'https://worker.junpgle.me/api';
const SAME_ORIGIN_API_HOSTS = new Set(['qbank.junpgle.me', 'qbank.junpgle.dev', 'cxcy.junpgle.me']);

export function isPreview(flag, hostname = '') {
  const host = hostname.toLowerCase();
  return flag === 'true' || host.endsWith('.question-bank-456.pages.dev');
}

export function resolveApiBase(preview, configured = '', hostname = '') {
  if (preview) {
    if (!configured) return PRODUCTION_API;
    try {
      const url = new URL(configured);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return null;
      return url.href.replace(/\/+$/, '');
    } catch { return null; }
  }
  if (SAME_ORIGIN_API_HOSTS.has(String(hostname).toLowerCase())) return '/api';
  return PRODUCTION_API;
}
