const PRODUCTION_API = 'https://worker.junpgle.me/api';

export function isPreview(flag, hostname = '') {
  const host = hostname.toLowerCase();
  return flag === 'true' || host.endsWith('.question-bank-456.pages.dev');
}

export function resolveApiBase(preview, configured = '') {
  if (!preview) return PRODUCTION_API;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:' || url.hostname === 'worker.junpgle.me' || url.username || url.password || url.search || url.hash) return null;
    return url.href.replace(/\/+$/, '');
  } catch { return null; }
}
