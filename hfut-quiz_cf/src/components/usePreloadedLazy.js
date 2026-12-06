import { lazy, useEffect, useMemo } from 'react';

/**
 * 懒加载组件 + 空闲预取。
 *
 * 为什么需要：首页两个入口点击后会做一次「共享元素」视图过渡，过渡的 DOM 更新是同步完成的。
 * 弹窗若还在加载，新画面里没有弹窗，它会在过渡中途突然出现，看起来就是一闪。
 *
 * - 组件仍是 React.lazy，首屏不加载它；
 * - 挂载后在浏览器空闲时调用 load()（幂等），代码与状态都就绪后渲染是同步的；
 * - load.isReady() 在就绪前返回 false，点击时可先等待，避免过渡先于弹窗开始。
 */
export function usePreloadedLazy(load) {
  const component = useMemo(() => lazy(() => load()), [load]);

  useEffect(() => {
    const start = () => { load().catch(() => {}); };
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(start, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    }
    // 不支持空闲回调的浏览器（Safari）稍后再加载。
    const id = setTimeout(start, 800);
    return () => clearTimeout(id);
  }, [load]);

  return component;
}
