import { forceAppReload } from './appUpdate.js';
import { describeResourceUrl } from './resourceLoadProgress.js';

export const CHUNK_AUTO_RELOAD_KEY = 'qbank_chunk_auto_reload_at';
export const DEFAULT_AUTO_RELOAD_COOLDOWN_MS = 60_000;

const CHUNK_LOAD_ERROR_PATTERN =
  /dynamically imported module|loading chunk|importing a module script|module script failed|failed to fetch.*module|preload css/i;

const FAILED_RESOURCE_URL_PATTERN =
  /https?:\/\/[^\s'"()]+?\.(?:m?js|css)(?:[?#][^\s'"()]*)?|\/assets\/[^\s'"()]+?\.(?:m?js|css)(?:[?#][^\s'"()]*)?|[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(?:m?js|css)(?:[?#][^\s'"()]*)?/i;

function getErrorMessage(error) {
  return typeof error === 'string'
    ? error
    : typeof error?.message === 'string'
      ? error.message
      : String(error || '');
}

function extractFilename(url) {
  if (!url) return '';
  const withoutHash = url.split('#')[0];
  const withoutQuery = withoutHash.split('?')[0];
  const parts = withoutQuery.split('/');
  return parts[parts.length - 1] || '';
}

export function isChunkLoadError(error) {
  return CHUNK_LOAD_ERROR_PATTERN.test(getErrorMessage(error));
}

export function describeChunkFailure(error, { online = true } = {}) {
  const message = getErrorMessage(error);
  const match = message.match(FAILED_RESOURCE_URL_PATTERN);
  const matchedUrl = match ? match[0] : '';
  const filename = extractFilename(matchedUrl);
  const moduleLabel = matchedUrl ? describeResourceUrl(matchedUrl) : '页面依赖模块';

  let kind = 'module';
  if (online === false) {
    kind = 'offline';
  } else if (/preload css/i.test(message) || /\.css$/i.test(filename)) {
    kind = 'css';
  }

  if (kind === 'offline') {
    return {
      kind,
      moduleLabel,
      filename,
      summary: filename
        ? `当前设备处于离线状态，无法加载「${moduleLabel}」（${filename}）。`
        : '当前设备处于离线状态，无法加载所需的页面模块。',
      reasons: ['当前网络已断开，且该模块尚未缓存在本机。'],
      steps: [
        '恢复网络连接（或切换 Wi-Fi / 移动数据）。',
        '联网后点击下方「强制升级」重新加载最新页面（本地学习记录、错题与收藏均会保留）。',
        '若联网后仍无法恢复，可打开下方「独立恢复页面」通过安全启动模式进入。',
      ],
    };
  }

  if (kind === 'css') {
    return {
      kind,
      moduleLabel,
      filename,
      summary: filename
        ? `无法加载「${moduleLabel}」（${filename}）。`
        : '无法加载页面所需的样式资源。',
      reasons: [
        '网站刚发布新版本，当前标签页引用的旧样式文件已失效。',
        '当前网络波动、弱网或校园网/代理拦截了静态资源下载。',
      ],
      steps: [
        '点击下方「强制升级」，清理旧版缓存并重新加载最新版（不会清除本地学习记录、错题与收藏）。',
        '若升级失败，请切换网络（如改用移动数据 / Wi-Fi）后再次点击「强制升级」。',
        '若持续无法进入，请点击下方「独立恢复页面」使用安全启动模式进入。',
      ],
    };
  }

  return {
    kind,
    moduleLabel,
    filename,
    summary: filename
      ? `无法下载「${moduleLabel}」程序文件（${filename}）。`
      : '无法下载页面所需的程序模块文件。',
    reasons: [
      '网站刚发布新版本，当前标签页仍停留在旧版本，旧版程序文件已下线。',
      '当前网络波动、弱网或校园网/代理中断了模块下载。',
    ],
    steps: [
      '点击下方「强制升级」，清理旧版缓存并加载最新版（不会清除本地学习记录、错题与收藏）。',
      '若点击后仍失败，请检查网络或切换移动数据 / Wi-Fi 后重试。',
      '若持续无法进入，请点击下方「独立恢复页面」使用安全启动模式进入。',
    ],
  };
}

export function shouldAutoReloadForChunkError({
  storage,
  now = Date.now(),
  pathname = '',
  online = true,
  cooldownMs = DEFAULT_AUTO_RELOAD_COOLDOWN_MS,
} = {}) {
  if (online === false) return false;
  if (/\/safe(?:\.html)?\/?$/.test(pathname)) return false;

  try {
    const raw = storage?.getItem(CHUNK_AUTO_RELOAD_KEY);
    if (raw !== null && raw !== undefined && raw !== '') {
      const last = Number(raw);
      if (Number.isFinite(last) && now - last < cooldownMs) return false;
    }
  } catch {
    // 忽略隐私模式或受限存储读取异常
  }

  try {
    storage?.setItem(CHUNK_AUTO_RELOAD_KEY, String(now));
  } catch {
    // 忽略存储写入异常
  }

  return true;
}

export async function retryDynamicImport(loader, options = {}) {
  const {
    retries = 1,
    timeoutMs = 20000,
    retryDelayMs = 400,
    autoReload = true,
    cooldownMs = DEFAULT_AUTO_RELOAD_COOLDOWN_MS,
    navigationGraceMs = 5000,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false),
    getPathname = () => (typeof window === 'undefined' ? '' : window.location.pathname),
    getStorage = () => (typeof sessionStorage === 'undefined' ? null : sessionStorage),
    now = () => Date.now(),
    reload = () => forceAppReload({ reuseAssets: true }),
  } = options;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      let timer;
      try {
        return await Promise.race([
          Promise.resolve().then(loader),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Loading chunk timed out')), timeoutMs);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    } catch (error) {
      lastError = error;
      if (!isChunkLoadError(error)) {
        throw error;
      }
      if (attempt < retries && isOnline()) {
        await sleep(retryDelayMs);
        continue;
      }
      break;
    }
  }

  if (
    autoReload &&
    shouldAutoReloadForChunkError({
      storage: getStorage(),
      now: now(),
      pathname: getPathname(),
      online: isOnline(),
      cooldownMs,
    })
  ) {
    try {
      await reload();
      await sleep(navigationGraceMs);
    } catch {
      // 探测或重载失败时回退到抛出原始错误
    }
  }

  throw lastError;
}
