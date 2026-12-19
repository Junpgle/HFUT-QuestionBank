import { createContext, useContext, useSyncExternalStore } from 'react';

// 页面只声明自己的导航配置；只有根布局创建真正的导航栏。
export function createPageChromeStore() {
  let snapshot = null;
  const listeners = new Set();
  const notify = () => listeners.forEach(listener => listener());
  return {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getSnapshot: () => snapshot,
    publish(owner, props) { snapshot = { owner, props }; notify(); },
    clear(owner) {
      if (snapshot?.owner !== owner) return;
      const previous = snapshot;
      // PageNav 通常会在同一次 React 提交中由新页面接手。延后清理到微任务，
      // 让新 owner 有机会先发布，避免全局顶栏短暂退回默认状态再重新出现。
      Promise.resolve().then(() => {
        if (snapshot !== previous) return;
        snapshot = null;
        notify();
      });
    },
  };
}

export const PageChromeContext = createContext(null);
export const EMPTY_CHROME = {};

export function useHasPageChrome() {
  return Boolean(useContext(PageChromeContext));
}

export function usePageChrome() {
  const store = useContext(PageChromeContext);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  // 页面切换期间保留上一份配置，等新页面发布后再替换，避免导航栏闪回默认布局。
  return snapshot?.props ?? EMPTY_CHROME;
}
