import { lazy, useEffect, useState } from 'react';

/**
 * 弹窗代码的按需加载器：页面挂载后空闲时预取，点击时若未就绪先等它加载完。
 *
 * 注意不能用 React.lazy 包装弹窗：lazy 在「已就绪 / 加载中」两种状态下都会把加载结果包成
 * Promise 再抛出，React 会因此把渲染当作挂起、下一帧才重试。弹窗于是从句柄挂载后晚一帧才出现，
 * 共享元素过渡里就会闪一下。这里改为在挂载时就决定用哪份代码：
 * 预取到了直接同步渲染，没预取到就等加载完成再把组件挂进页面。
 */
export function createModalLoader(loader) {
    let state = {status: 'idle', module: null, promise: null};

    const load = () => {
        if (state.status === 'ready') return Promise.resolve(state.module);
        if (!state.promise) {
            const promise = loader().then(
                module => { state = {status: 'ready', module, promise: null}; return module; },
                error => { state = {status: 'idle', module: null, promise: null}; throw error; },
            );
            state = {status: 'loading', module: null, promise};
        }
        return state.promise;
    };

    const getModule = () => (state.status === 'ready' ? state.module : null);
    const isReady = () => state.status === 'ready';

    // 挂载后在浏览器空闲时预取，不和首屏资源抢带宽；返回取消函数供组件卸载时调用。
    const prefetch = () => {
        if (state.status !== 'idle') return () => {};
        const start = () => { load().catch(() => {}); };
        if (typeof requestIdleCallback === 'function') {
            const id = requestIdleCallback(start, {timeout: 2000});
            return () => cancelIdleCallback(id);
        }
        const id = setTimeout(start, 800);
        return () => clearTimeout(id);
    };

    return {load, isReady, getModule, prefetch};
}

// 组件挂载后空闲时预取。
export function useIdlePrefetch(loader) {
    useEffect(() => loader.prefetch(), [loader]);
}

export function useModalModule(show, loader) {
    const [mod, setMod] = useState(() => loader.getModule());
    useEffect(() => {
        if (!show || mod) return undefined;
        let cancelled = false;
        loader.load().then(
            loaded => { if (!cancelled && loaded) setMod(loaded); },
            error => {
                if (cancelled) return;
                console.error('弹窗代码加载失败', error);
                window.alert('页面资源加载失败，请检查网络后重试。');
            },
        );
        return () => { cancelled = true; };
    }, [show, mod, loader]);
    return [mod, setMod];
}

export { lazy };
