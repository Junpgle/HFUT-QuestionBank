import { lazy, useCallback, useEffect, useState } from 'react';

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

export function useModalModule(show, loader, { silentError = false, waitForTransition } = {}) {
    const [mod, setMod] = useState(() => loader.getModule());
    const [attempt, setAttempt] = useState(0);
    const [errorState, setErrorState] = useState({ attempt: -1, error: null });
    const [loadedFromFallback, setLoadedFromFallback] = useState(false);
    const [prevShow, setPrevShow] = useState(show);

    if (show && !prevShow) {
        setPrevShow(true);
        const ready = loader.getModule();
        if (ready && !mod) {
            setMod(ready);
        } else if (errorState.error) {
            setAttempt(v => v + 1);
        }
    } else if (!show && prevShow) {
        setPrevShow(false);
        if (loadedFromFallback) {
            setLoadedFromFallback(false);
        }
    }

    const retry = useCallback(() => setAttempt(v => v + 1), []);
    const error = show && !mod && errorState.attempt === attempt ? errorState.error : null;
    const loading = Boolean(show && !mod && !error);

    useEffect(() => {
        if (!show || mod) return undefined;
        let cancelled = false;
        loader.load().then(
            async loaded => {
                if (waitForTransition) await waitForTransition();
                if (!cancelled && loaded) {
                    setLoadedFromFallback(true);
                    setMod(loaded);
                }
            },
            async err => {
                if (waitForTransition) await waitForTransition();
                if (cancelled) return;
                console.error('弹窗代码加载失败', err);
                setErrorState({
                    attempt,
                    error: err instanceof Error ? err : new Error(String(err || '加载失败')),
                });
                if (!silentError) {
                    window.alert('页面资源加载失败，请检查网络后重试。');
                }
            },
        );
        return () => { cancelled = true; };
    }, [show, mod, loader, attempt, silentError, waitForTransition]);
    return [mod, setMod, { error, retry, loading, fromLoading: Boolean(show && mod && loadedFromFallback) }];
}

export { lazy };
