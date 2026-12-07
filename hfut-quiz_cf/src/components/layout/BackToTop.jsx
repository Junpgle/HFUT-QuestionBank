import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

// 页面滚动超过一段距离后，右下角出现「回到顶部」按钮；点击回到页面顶部。
// 滚动容器是 #root；在考试、答题等沉浸页没有导航栏时不显示。
export function BackToTop({ threshold = 600 }) {
    const [visible, setVisible] = useState(false);
    // 水平位置跟随当前页面内容容器的右边界，避免压住不同宽度的内容。
    const [right, setRight] = useState(null);
    // 留白放不下整颗按钮时缩小一号，仍塞进留白里。
    const [compact, setCompact] = useState(false);
    useEffect(() => {
        const viewport = document.getElementById('root');
        if (!viewport) return undefined;
        let frame = 0;
        const update = () => {
            // 内容不长的页面滚不到阈值，按可滚动距离的一半折中，保证也能出现。
            const maxScroll = viewport.scrollHeight - viewport.clientHeight;
            setVisible(viewport.scrollTop > Math.min(threshold, Math.max(120, maxScroll / 2)));
            measure();
        };
        // 取当前页面最宽的内容容器与页脚文字区，按钮避开它们的右边界。
        const measure = () => {
            const bounds = viewport.getBoundingClientRect();
            let rightEdge = -Infinity;
            let widest = 0;
            for (const el of viewport.querySelectorAll('.app-container')) {
                const rect = el.getBoundingClientRect();
                if (rect.width > widest) widest = rect.width;
                if (rect.right > rightEdge) rightEdge = rect.right;
            }
            if (!widest) { setRight(null); return; }
            // 留白够就把整颗按钮放进内容右侧的留白；留白不足时缩小按钮塞进留白，避免压住正文和页脚链接。
            const gap = Math.round(bounds.right - rightEdge);
            const size = 44;
            if (gap >= size + 12) {
                setRight(gap - size - 12);
                setCompact(false);
            } else if (gap >= 36) {
                // 缩到 36px，整颗塞进留白里。
                setRight(gap - 36 - 1);
                setCompact(true);
            } else {
                setRight(16);
                setCompact(true);
            }
        };
        update();
        viewport.addEventListener('scroll', update, { passive: true });
        // 切换页面后内容宽度会变，重新测量按钮的水平位置（只监听顶层子节点，避免频繁触发）。
        const mutate = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); }); }) : null;
        mutate?.observe(viewport, { childList: true });
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
        resize?.observe(viewport);
        return () => {
            cancelAnimationFrame(frame);
            viewport.removeEventListener('scroll', update);
            mutate?.disconnect();
            resize?.disconnect();
        };
    }, [threshold]);
    if (!visible) return null;
    return (
        <button
            type="button"
            aria-label="回到顶部"
            title="回到顶部"
            onClick={() => document.getElementById('root')?.scrollTo({ top: 0, behavior: 'smooth' })}
            className={`qbank-press fixed z-40 inline-flex items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-600 shadow-pop backdrop-blur supports-[backdrop-filter]:bg-white/80 transition-colors hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:text-blue-300 dark:supports-[backdrop-filter]:bg-slate-900/80 ${compact ? 'h-9 w-9' : 'h-11 w-11'}`}
            style={{
                right: right === null ? 'calc(var(--qbank-safe-right) + 1rem)' : `calc(var(--qbank-safe-right) + ${right}px)`,
                bottom: 'calc(var(--qbank-safe-bottom) + 1.75rem)',
            }}
        >
            <ArrowUp size={compact ? 17 : 20} aria-hidden="true" />
        </button>
    );
}
