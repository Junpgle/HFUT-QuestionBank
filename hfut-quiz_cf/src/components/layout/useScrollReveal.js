import { useEffect } from 'react';

/**
 * 滚动到视口时浮出内容（参考 saltgardenia.github.io 的做法）：
 * 给元素加上 .qbank-reveal，进入视口后加 .is-visible，滚出去再移除，可以反复触发。
 * 子元素带 .qbank-reveal-stagger 时按顺序错峰浮出。
 *
 * 滚动容器是 #root，所以观察的 root 固定为它；未提供时退回视口。
 * 页面切换后新内容也会被同一个观察器接管（MutationObserver 补挂）。
 */
export function useScrollReveal({ selector = '.qbank-reveal', threshold = 0.08, rootMargin = '0px 0px -40px 0px', enabled = true } = {}) {
    useEffect(() => {
        if (!enabled) return;
        const root = document.getElementById('root');
        // 尊重系统的「减弱动态效果」：直接显示，不做位移与淡入。
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
        if (typeof IntersectionObserver !== 'function') return undefined;
        const scope = root || document;
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                // 与参考站点一致：进入视口浮出，离开后复位，下次滚回来重新播放。
                entry.target.classList.toggle('is-visible', entry.isIntersecting);
            }
        }, { root: root || null, threshold, rootMargin });
        const observeIn = node => {
            if (node.nodeType !== 1) return;
            if (node.matches?.(selector)) observer.observe(node);
            for (const el of node.querySelectorAll?.(selector) || []) observer.observe(el);
        };
        const observeAll = () => {
            // StrictMode 会先卸载再挂载：每次都重新观察，避免旧的标记让元素漏掉新观察器。
            for (const el of scope.querySelectorAll(selector)) observer.observe(el);
        };
        observeAll();
        // 切页或列表重渲染后，把新增节点补进观察器；React 复用旧节点时再整体补扫一次。
        let frame = 0;
        const mutate = typeof MutationObserver === 'function'
            ? new MutationObserver(records => {
                for (const record of records) {
                    for (const node of record.addedNodes) observeIn(node);
                }
                if (!frame) frame = requestAnimationFrame(() => { frame = 0; observeAll(); });
            })
            : null;
        mutate?.observe(scope, { childList: true, subtree: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            mutate?.disconnect();
        };
    }, [selector, threshold, rootMargin, enabled]);
}
