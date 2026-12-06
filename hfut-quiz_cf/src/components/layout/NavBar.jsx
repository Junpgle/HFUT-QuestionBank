import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { FullscreenButton } from '../FullscreenButton';
import { ICON_BUTTON, cn } from '../ui/styles.js';

// 页签沿用站内已有名称；手机上「关于 Qbank」缩写为「关于」才能单行排下。
const TABS = [
  { to: '#/', label: '题库' },
  { to: '#/report', label: '数据报表' },
  { to: '#/about', label: '关于 Qbank', short: '关于' },
];


const CRUMB_BUTTON = 'qb-press inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-slate-600 outline-none transition-colors hover:bg-slate-900/[.06] hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white';

// 滚动后才显示发丝线与投影（滚动边缘效果），代替常驻分隔线。
function useScrolled(threshold = 4) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const viewport = document.getElementById('root');
    if (!viewport) return undefined;
    const update = () => setScrolled(viewport.scrollTop > threshold);
    update();
    viewport.addEventListener('scroll', update, { passive: true });
    return () => viewport.removeEventListener('scroll', update);
  }, [threshold]);
  return scrolled;
}

function NavTabs() {
  const { pathname } = useLocation();
  const active = `#${pathname === '/' ? '/' : pathname}`;
  return (
    <nav aria-label="主导航" className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {TABS.map((tab) => {
        const isActive = tab.to === active;
        return (
          <a
            key={tab.to}
            href={tab.to}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center rounded-lg px-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:px-3',
              isActive
                ? 'bg-slate-900/[.07] text-slate-950 dark:bg-white/[.12] dark:text-white'
                : 'text-slate-600 hover:bg-slate-900/[.04] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white',
            )}
          >
            <span className="sm:hidden">{tab.short || tab.label}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </a>
        );
      })}
    </nav>
  );
}

/**
 * 全局导航栏。
 * - root：首页、报表、关于等一级页面，页签在所有宽度下显示。
 * - 其它页面：桌面端在页签之后显示标题或返回键；手机端隐藏页签，由返回键负责回退。
 * actions 是右侧操作区，各页面只放入自己原有的顶栏按钮。
 */
export function NavBar({ variant = 'root', title, back, actions, fullscreen = true }) {
  const scrolled = useScrolled();
  // 带返回键或标题的页面一律按详情页处理：手机上用返回键取代页签。
  const isRoot = variant === 'root' && !back && !title;
  return (
    <header data-app-nav data-scrolled={scrolled ? 'true' : 'false'} className="app-nav">
      <div className="app-container flex h-[52px] items-center gap-2 sm:gap-3">
        <a
          href="#/"
          aria-label="返回首页"
          className="qb-press inline-flex h-10 shrink-0 items-center gap-2 rounded-lg pr-2 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
            <BookOpen size={16} aria-hidden="true" />
          </span>
          <span className="hidden text-[15px] font-bold tracking-tight text-slate-950 sm:inline dark:text-slate-50">Qbank</span>
        </a>

        {isRoot && (
          <div className="min-w-0 flex-1 sm:pl-3">
            <NavTabs />
          </div>
        )}

        {!isRoot && (
          <>
            <div className="hidden min-w-0 items-center md:flex">
              <NavTabs />
            </div>
            {back && (
              <>
                <ChevronRight size={14} className="hidden shrink-0 text-slate-400 md:block dark:text-slate-500" aria-hidden="true" />
                <button type="button" onClick={back.onClick} className={CRUMB_BUTTON}>
                  <ChevronLeft size={16} aria-hidden="true" />
                  {back.label}
                </button>
              </>
            )}
            {title && (
              <>
                <ChevronRight size={14} className="hidden shrink-0 text-slate-400 md:block dark:text-slate-500" aria-hidden="true" />
                <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>
              </>
            )}
            {!back && !title && <div className="flex-1" />}
          </>
        )}

        <div className="relative ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          {actions}
          {fullscreen && <FullscreenButton className={ICON_BUTTON} size={18} />}
        </div>
      </div>
    </header>
  );
}
