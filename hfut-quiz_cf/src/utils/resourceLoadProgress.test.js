import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createResourceLoadTracker,
  describeResourceUrl,
} from './resourceLoadProgress.js';

function createFakeLink(rel, href) {
  const listeners = new Map();
  return {
    tagName: 'LINK',
    rel,
    href,
    getAttribute(name) {
      if (name === 'rel') return rel;
      if (name === 'href') return href;
      return null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of [...(listeners.get(type) || [])]) {
        listeners.get(type)?.delete(fn);
        fn({ type });
      }
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
  };
}

function createFakeEnv() {
  const links = [];
  const perfEntries = [];
  const mutationObservers = [];
  const perfObservers = [];

  const head = {
    querySelectorAll() {
      return links.filter(link =>
        link.rel === 'modulepreload' || link.rel === 'stylesheet',
      );
    },
    appendLink(link) {
      links.push(link);
      for (const observer of mutationObservers) {
        if (!observer.disconnected) {
          observer.callback([{ addedNodes: [link] }]);
        }
      }
      return link;
    },
  };

  class FakeMutationObserver {
    constructor(callback) {
      this.callback = callback;
      this.disconnected = false;
      mutationObservers.push(this);
    }
    observe() {}
    disconnect() {
      this.disconnected = true;
    }
  }

  class FakePerformanceObserver {
    constructor(callback) {
      this.callback = callback;
      this.disconnected = false;
      perfObservers.push(this);
    }
    observe() {}
    disconnect() {
      this.disconnected = true;
    }
  }

  const perf = {
    getEntriesByType(type) {
      return type === 'resource' ? perfEntries : [];
    },
    emitResource(name) {
      perfEntries.push({ name });
      for (const observer of perfObservers) {
        if (!observer.disconnected) {
          observer.callback({ getEntries: () => [{ name }] });
        }
      }
    },
  };

  return {
    doc: { head },
    head,
    perf,
    MutationObserverCtor: FakeMutationObserver,
    PerformanceObserverCtor: FakePerformanceObserver,
    mutationObservers,
    perfObservers,
  };
}

test('describeResourceUrl maps CSS, known Vite chunks, and fallback labels', () => {
  assert.equal(describeResourceUrl('https://example.com/assets/index-C50n2bvq.css'), '页面样式资源');
  assert.equal(describeResourceUrl('./assets/App-BNWUFfP_.js'), '学习工作区核心');
  assert.equal(describeResourceUrl('./assets/SmartLearning-uG3oJUr9.js?v=1#top'), '智能学习引擎');
  assert.equal(describeResourceUrl('./assets/PrivateQuestionBankBrowse-BIdrrLgx.js'), '私有题库速览组件');
  assert.equal(describeResourceUrl('./assets/QuestionBankBrowse-5d7ZVg4t.js'), '题库速览组件');
  assert.equal(describeResourceUrl('./assets/quizConfig-C3pH5jZB.js'), '题库与考试配置');
  assert.equal(describeResourceUrl('./assets/chevron-right-yFM2mG92.js'), '页面依赖模块');
});

test('tracker ignores pre-existing links, updates progress via load and PerformanceObserver, and prefers specific labels', async () => {
  const env = createFakeEnv();
  env.head.appendLink(createFakeLink('stylesheet', 'https://app.test/assets/index-old.css'));

  const tracker = createResourceLoadTracker(env);
  const snapshots = [];
  tracker.subscribe('study', () => snapshots.push(tracker.getSnapshot('study')));

  let resolveLoad;
  const load = tracker.trackLoad('study', () => {
    const depLink = createFakeLink('modulepreload', 'https://app.test/assets/chevron-right-12345678.js');
    const appLink = createFakeLink('modulepreload', 'https://app.test/assets/App-BNWUFfP_.js');
    const cssLink = createFakeLink('stylesheet', 'https://app.test/assets/App-12345678.css');
    env.head.appendLink(depLink);
    env.head.appendLink(appLink);
    env.head.appendLink(cssLink);
    return new Promise(resolve => { resolveLoad = () => resolve({ ok: true }); });
  });

  const promise = load();
  const initial = tracker.getSnapshot('study');
  assert.equal(initial.status, 'loading');
  assert.equal(initial.total, 3);
  assert.equal(initial.completed, 0);
  assert.equal(initial.percent, 0);
  assert.equal(initial.pendingLabel, '学习工作区核心');
  assert.equal(tracker.getSnapshot('study'), initial);

  const links = env.head.querySelectorAll();
  const depLink = links[1];
  const appLink = links[2];
  const cssLink = links[3];

  appLink.dispatch('load');
  const afterFirst = tracker.getSnapshot('study');
  assert.equal(afterFirst.completed, 1);
  assert.equal(afterFirst.percent, 32);
  assert.equal(afterFirst.pendingLabel, '页面样式资源');

  env.perf.emitResource(cssLink.href);
  const afterSecond = tracker.getSnapshot('study');
  assert.equal(afterSecond.completed, 2);
  assert.equal(afterSecond.percent, 63);
  assert.equal(afterSecond.pendingLabel, '页面依赖模块');

  depLink.dispatch('load');
  const afterAllDownloaded = tracker.getSnapshot('study');
  assert.equal(afterAllDownloaded.completed, 3);
  assert.equal(afterAllDownloaded.percent, 95);
  assert.equal(afterAllDownloaded.pendingLabel, '');

  resolveLoad();
  await promise;

  const done = tracker.getSnapshot('study');
  assert.equal(done.status, 'done');
  assert.equal(done.percent, 100);
  assert.equal(env.mutationObservers.every(o => o.disconnected), true);
  assert.equal(env.perfObservers.every(o => o.disconnected), true);
  assert.ok(snapshots.length >= 4);
});

test('tracker returns null percent when no measurable links are added', async () => {
  const env = createFakeEnv();
  const tracker = createResourceLoadTracker(env);
  let resolveLoad;
  const load = tracker.trackLoad('report', () => new Promise(resolve => { resolveLoad = resolve; }));

  const promise = load();
  const snap = tracker.getSnapshot('report');
  assert.equal(snap.status, 'loading');
  assert.equal(snap.total, 0);
  assert.equal(snap.percent, null);
  assert.equal(tracker.getSnapshot('report'), snap);

  resolveLoad('done');
  await promise;
  assert.equal(tracker.getSnapshot('report').percent, 100);
});

test('tracker deduplicates concurrent calls and allows retry after rejection', async () => {
  const env = createFakeEnv();
  const tracker = createResourceLoadTracker(env);
  let calls = 0;

  const failLoader = tracker.trackLoad('about', () => {
    calls += 1;
    return new Promise((_, reject) => setTimeout(() => reject(new Error('network error')), 0));
  });

  const p1 = failLoader();
  const p2 = failLoader();
  assert.equal(p1, p2);
  assert.equal(calls, 1);

  await assert.rejects(p1, /network error/);
  assert.equal(tracker.getSnapshot('about').status, 'error');

  const retryLoader = tracker.trackLoad('about', () => {
    calls += 1;
    return Promise.resolve('recovered');
  });

  assert.equal(await retryLoader(), 'recovered');
  assert.equal(calls, 2);
  assert.equal(tracker.getSnapshot('about').status, 'done');
  assert.equal(tracker.getSnapshot('about').percent, 100);
});
