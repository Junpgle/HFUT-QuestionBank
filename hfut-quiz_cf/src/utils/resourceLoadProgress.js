const CHUNK_LABELS = [
  ['PrivateQuestionBankBrowse', '私有题库速览组件'],
  ['QuestionBankBrowse', '题库速览组件'],
  ['QuestionCorrection', '题目纠错模块'],
  ['QuestionCompare', '题目对比模块'],
  ['QuestionDetailModal', '题目详情弹窗'],
  ['QuizDiscussionPanel', '讨论区组件'],
  ['QuizQuestionPanel', '答题面板组件'],
  ['QuizNavControls', '答题导航组件'],
  ['QuizSidebar', '答题侧边栏'],
  ['SmartLearning', '智能学习引擎'],
  ['BankSquare', '题库广场组件'],
  ['RankingPage', '易错榜组件'],
  ['Report', '学习报表组件'],
  ['Introduce', '产品介绍页面'],
  ['AboutPage', '关于页面'],
  ['ReleaseNotes', '更新日志内容'],
  ['PasswordReset', '找回密码页面'],
  ['AccountPrivacy', '账号与隐私设置'],
  ['PrivacyPage', '隐私与条款页面'],
  ['LoginScreen', '登录界面'],
  ['Register', '注册页面'],
  ['AuthLayout', '账号页面布局'],
  ['MarkdownEngine', 'Markdown 渲染引擎'],
  ['Markdown', 'Markdown 排版组件'],
  ['innovationReview', '创新创业解析数据'],
  ['innovationBank', '创新创业题库索引'],
  ['maogaiParser', '毛概题库解析模块'],
  ['quizConfig', '题库与考试配置'],
  ['App', '学习工作区核心'],
];

const GENERIC_MODULE_LABEL = '页面依赖模块';
const LINK_SELECTOR = 'link[rel="modulepreload"], link[rel="stylesheet"]';

function extractBasename(url) {
  if (typeof url !== 'string' || !url) return '';
  const withoutHash = url.split('#')[0];
  const withoutQuery = withoutHash.split('?')[0];
  const parts = withoutQuery.split('/');
  return parts[parts.length - 1] || '';
}

export function describeResourceUrl(url) {
  const filename = extractBasename(url);
  if (!filename) return GENERIC_MODULE_LABEL;
  if (/\.css$/i.test(filename)) return '页面样式资源';
  for (const [prefix, label] of CHUNK_LABELS) {
    if (
      filename === `${prefix}.js` ||
      filename.startsWith(`${prefix}-`) ||
      filename.startsWith(`${prefix}.`)
    ) {
      return label;
    }
  }
  return GENERIC_MODULE_LABEL;
}

function getLinkHref(node) {
  if (!node) return '';
  return node.href || (typeof node.getAttribute === 'function' ? node.getAttribute('href') : '') || '';
}

function isTrackedLink(node) {
  if (!node || typeof node !== 'object') return false;
  const tag = String(node.tagName || '').toUpperCase();
  if (tag !== 'LINK') return false;
  const rel = String(node.rel || (typeof node.getAttribute === 'function' ? node.getAttribute('rel') : '') || '').toLowerCase();
  const tokens = rel.split(/\s+/);
  return tokens.includes('modulepreload') || tokens.includes('stylesheet');
}

function collectLinks(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return [];
  return Array.from(root.querySelectorAll(LINK_SELECTOR));
}

function computeSnapshot(session) {
  const total = session.urls.size;
  const completed = Math.min(session.completedUrls.size, total);
  let percent = null;
  if (session.status === 'done') {
    percent = 100;
  } else if (total > 0 && completed >= total) {
    percent = 95;
  } else if (total > 0) {
    percent = Math.round((completed / total) * 95);
  }

  let pendingLabel = '';
  if (session.status === 'loading' && completed < total) {
    let fallbackLabel = '';
    for (const url of session.urls) {
      if (session.completedUrls.has(url)) continue;
      const label = describeResourceUrl(url);
      if (label !== GENERIC_MODULE_LABEL) {
        pendingLabel = label;
        break;
      }
      if (!fallbackLabel) fallbackLabel = label;
    }
    if (!pendingLabel) pendingLabel = fallbackLabel;
  }

  const prev = session.snapshot;
  if (
    prev &&
    prev.status === session.status &&
    prev.total === total &&
    prev.completed === completed &&
    prev.percent === percent &&
    prev.pendingLabel === pendingLabel
  ) {
    return prev;
  }

  const next = {
    status: session.status,
    total,
    completed,
    percent,
    pendingLabel,
  };
  session.snapshot = next;
  return next;
}

export function createResourceLoadTracker(env = {}) {
  const doc = env.doc;
  const perf = env.perf;
  const MutationObserverCtor = env.MutationObserverCtor;
  const PerformanceObserverCtor = env.PerformanceObserverCtor;
  const sessions = new Map();
  const claimedLinks = new WeakSet();

  function getOrCreateSession(key) {
    let session = sessions.get(key);
    if (!session) {
      session = {
        status: 'idle',
        urls: new Set(),
        completedUrls: new Set(),
        promise: null,
        listeners: new Set(),
        snapshot: null,
      };
      session.snapshot = computeSnapshot(session);
      sessions.set(key, session);
    }
    return session;
  }

  function notify(session) {
    const prev = session.snapshot;
    const next = computeSnapshot(session);
    if (next === prev) return;
    session.listeners.forEach(listener => listener());
  }

  function getSnapshot(key) {
    if (!key) return null;
    const session = sessions.get(key);
    return session ? session.snapshot : null;
  }

  function subscribe(key, listener) {
    if (!key) return () => {};
    const session = getOrCreateSession(key);
    session.listeners.add(listener);
    return () => {
      session.listeners.delete(listener);
    };
  }

  function trackLoad(key, loader) {
    return () => {
      const session = getOrCreateSession(key);
      if (session.promise) return session.promise;

      const head = doc?.head;
      const existingUrls = new Set();
      for (const link of collectLinks(head)) {
        const href = getLinkHref(link);
        if (href) existingUrls.add(href);
      }

      session.status = 'loading';
      session.urls.clear();
      session.completedUrls.clear();
      notify(session);

      const cleanups = [];
      let mutationObserver = null;
      let perfObserver = null;
      const observedLinks = new Set();

      const markCompleted = (url) => {
        if (!url || !session.urls.has(url) || session.completedUrls.has(url)) return;
        session.completedUrls.add(url);
        notify(session);
      };

      const hasPerfEntry = (url) => {
        if (!perf || typeof perf.getEntriesByType !== 'function') return false;
        try {
          return perf.getEntriesByType('resource').some(entry => entry?.name === url);
        } catch {
          return false;
        }
      };

      const registerLink = (link) => {
        if (session.status !== 'loading' || !isTrackedLink(link)) return;
        const href = getLinkHref(link);
        if (!href || existingUrls.has(href)) return;
        if (!session.urls.has(href) && typeof link === 'object' && claimedLinks.has(link)) return;
        if (typeof link === 'object') claimedLinks.add(link);

        const isNewUrl = !session.urls.has(href);
        if (isNewUrl) {
          session.urls.add(href);
        }

        if (hasPerfEntry(href)) {
          session.completedUrls.add(href);
          if (isNewUrl) notify(session);
          return;
        }

        if (!observedLinks.has(link) && typeof link.addEventListener === 'function') {
          observedLinks.add(link);
          const onFinish = () => markCompleted(href);
          link.addEventListener('load', onFinish, { once: true });
          link.addEventListener('error', onFinish, { once: true });
          cleanups.push(() => {
            if (typeof link.removeEventListener === 'function') {
              link.removeEventListener('load', onFinish);
              link.removeEventListener('error', onFinish);
            }
          });
        }

        if (isNewUrl) notify(session);
      };

      const cleanupAll = () => {
        if (mutationObserver) {
          try {
            mutationObserver.disconnect();
          } catch {
            // 忽略浏览器不支持或已断开的观察器错误。
          }
          mutationObserver = null;
        }
        if (perfObserver) {
          try {
            perfObserver.disconnect();
          } catch {
            // 忽略浏览器不支持或已断开的观察器错误。
          }
          perfObserver = null;
        }
        while (cleanups.length > 0) {
          const fn = cleanups.pop();
          fn();
        }
      };

      if (typeof PerformanceObserverCtor === 'function') {
        try {
          perfObserver = new PerformanceObserverCtor((list) => {
            const entries = list?.getEntries?.() || [];
            for (const entry of entries) {
              if (entry?.name) markCompleted(entry.name);
            }
          });
          perfObserver.observe({ type: 'resource', buffered: false });
        } catch {
          perfObserver = null;
        }
      }

      if (head && typeof MutationObserverCtor === 'function') {
        try {
          mutationObserver = new MutationObserverCtor((records) => {
            for (const record of records) {
              for (const node of record?.addedNodes || []) {
                registerLink(node);
                if (node && typeof node.querySelectorAll === 'function') {
                  collectLinks(node).forEach(registerLink);
                }
              }
            }
          });
          mutationObserver.observe(head, { childList: true, subtree: true });
        } catch {
          mutationObserver = null;
        }
      }

      let rawPromise;
      try {
        rawPromise = Promise.resolve(loader());
      } catch (error) {
        rawPromise = Promise.reject(error);
      }

      for (const link of collectLinks(head)) {
        registerLink(link);
      }

      const tracked = rawPromise.then(
        (result) => {
          session.status = 'done';
          for (const url of session.urls) {
            session.completedUrls.add(url);
          }
          cleanupAll();
          notify(session);
          return result;
        },
        (error) => {
          session.status = 'error';
          session.promise = null;
          cleanupAll();
          notify(session);
          throw error;
        },
      );

      session.promise = tracked;
      return tracked;
    };
  }

  return {
    trackLoad,
    subscribe,
    getSnapshot,
  };
}

const defaultTracker = createResourceLoadTracker(
  typeof window !== 'undefined'
    ? {
        doc: typeof document !== 'undefined' ? document : undefined,
        perf: typeof performance !== 'undefined' ? performance : undefined,
        MutationObserverCtor: typeof MutationObserver !== 'undefined' ? MutationObserver : undefined,
        PerformanceObserverCtor: typeof PerformanceObserver !== 'undefined' ? PerformanceObserver : undefined,
      }
    : {},
);

export const trackResourceLoad = (key, loader) => defaultTracker.trackLoad(key, loader);
export const subscribeResourceLoad = (key, listener) => defaultTracker.subscribe(key, listener);
export const getResourceLoadSnapshot = (key) => defaultTracker.getSnapshot(key);
