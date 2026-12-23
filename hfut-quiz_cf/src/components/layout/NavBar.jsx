import { cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { navigateStudyPage } from '../../utils/studyNavigation.js';
import { BookOpen, Check, ChevronDown, ChevronLeft, CircleArrowUp, Database, Download, DownloadCloud, FileDown, FileUp, House, KeyRound, Loader2, LogIn, LogOut, Menu, MessageSquarePlus, Settings, UploadCloud } from 'lucide-react';
import { GithubIcon } from '../ui/GithubIcon.jsx';
import { FullscreenButton } from '../FullscreenButton';
import { getInstallMode, openPwaInstall, subscribeInstallMode } from '../../utils/pwaInstall.js';
import { ICON_BUTTON, cn } from '../ui/styles.js';
import { ThemeToggleButton } from '../ui/Button.jsx';
import { useViewportMenuStyle } from '../ui/useViewportMenuStyle.js';
import { useNavActions } from './NavActionsContext.jsx';
import { useFeedback } from '../FeedbackContext.js';
import { getThemeMode, setThemeMode as applyThemeMode } from '../../utils/theme.js';
import {
  FONT_SCALE_CHANGED_EVENT,
  getFontScalePercent,
  resetFontScalePercent,
  setFontScalePercent,
} from '../../utils/fontScale.js';

export const GITHUB_URL = 'https://github.com/Junpgle/HFUT-QuestionBank';
// 导航页签：宽窄屏共用同一标签，窄屏通过间距适配。
const TABS = [
  { to: '#/', label: '首页', icon: House },
  { to: '#/square', label: '题库', icon: BookOpen },
  { to: '#/report', label: '数据', icon: Database },
  { to: '#/account', label: '账号', icon: KeyRound },
];

const HOME_ICON_BUTTON = 'qb-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm outline-none transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300';

// 普通页面离开顶部后显示悬浮底色；首页则跟随文档中的导航占位，
// 占位完全滚出视口后再吸附到顶部。
function useNavPlacement(anchorRef) {
  const [placement, setPlacement] = useState(() => ({ top: null, floating: false, ready: !anchorRef }));
  useLayoutEffect(() => {
    const viewport = document.getElementById('root');
    if (!viewport) return undefined;
    let frame = 0;
    const measure = () => {
      if (anchorRef) {
        const anchor = anchorRef.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const safeTop = Number.parseFloat(
          window.getComputedStyle(document.documentElement).getPropertyValue('--qbank-safe-top'),
        ) || 0;
        const floating = rect.bottom <= safeTop + 1;
        // 完整导航始终固定在安全区顶部；按钮仍在视口内时只显示页面内的独立导航按钮。
        const top = safeTop;
        setPlacement(current => (
          current.ready && current.floating === floating && current.top === top
            ? current
            : { top, floating, ready: true }
        ));
      } else {
        const floating = viewport.scrollTop > 1;
        setPlacement(current => (
          current.ready && current.floating === floating && current.top === null
            ? current
            : { top: null, floating, ready: true }
        ));
      }
    };
    const scheduleMeasure = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };
    measure();
    viewport.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    let observer;
    if (anchorRef?.current?.parentElement && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleMeasure);
      // Hero 内容高度变化时也重新测量，避免按钮组位置改变后吸顶时机滞后。
      observer.observe(anchorRef.current.parentElement);
    }
    return () => {
      viewport.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [anchorRef]);
  return placement;
}

// 移动端按滚动方向自动收起全局顶栏；桌面端始终保持原样。
function useMobileNavVisibility(routeKey, navRef) {
  const [hidden, setHidden] = useState(false);
  const previousTopRef = useRef(0);
  const directionRef = useRef(0);
  const directionDistanceRef = useRef(0);

  useEffect(() => {
    const viewport = document.getElementById('root');
    if (!viewport || typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia('(max-width: 767px)');
    const reset = () => {
      previousTopRef.current = Math.max(0, viewport.scrollTop);
      directionRef.current = 0;
      directionDistanceRef.current = 0;
      setHidden(false);
    };
    reset();

    const handleScroll = () => {
      const currentTop = Math.max(0, viewport.scrollTop);
      const delta = currentTop - previousTopRef.current;
      previousTopRef.current = currentTop;

      // 宽屏不参与自动隐藏；回到顶部、打开菜单时也立即恢复顶栏。
      if (!media.matches || currentTop <= 48 || navRef.current?.querySelector('[aria-expanded="true"]')) {
        directionRef.current = 0;
        directionDistanceRef.current = 0;
        setHidden(false);
        return;
      }
      // 慢滑时单帧可能只有 1px，保留同向位移，由下方累计距离过滤抖动。
      if (delta === 0) return;

      const direction = delta > 0 ? 1 : -1;
      if (direction !== directionRef.current) {
        directionRef.current = direction;
        directionDistanceRef.current = 0;
      }
      directionDistanceRef.current += Math.abs(delta);

      // 页面向下滚动一小段后收起；只要用户开始向回滚动，就及时恢复。
      if (direction > 0 && currentTop > 72 && directionDistanceRef.current >= 14) {
        setHidden(true);
      } else if (direction < 0 && directionDistanceRef.current >= 8) {
        setHidden(false);
      }
    };

    viewport.addEventListener('scroll', handleScroll, { passive: true });
    if (media.addEventListener) media.addEventListener('change', reset);
    else media.addListener(reset);
    return () => {
      viewport.removeEventListener('scroll', handleScroll);
      if (media.removeEventListener) media.removeEventListener('change', reset);
      else media.removeListener(reset);
    };
  }, [routeKey, navRef]);

  return hidden;
}

export function HomeNavButtons({ anchorRef, leadActions, actions, settingsItems }) {
  // 首页本身就是题库入口，因此第一排只保留数据、账号、关于。
  const homeTabs = TABS.filter(tab => tab.to !== '#/');
  const navigate = useNavigate();
  const compactLeadActions = isValidElement(leadActions)
    ? cloneElement(leadActions, { compact: true })
    : leadActions;
  return (
    <div ref={anchorRef} data-home-nav-buttons className="w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-2.5">
        <nav aria-label="首页快捷导航" data-home-nav-pages className="flex flex-wrap items-center gap-2">
          {homeTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to.replace(/^#/, '')}

                onClick={event => { if (isPlainClick(event) && tab.to.startsWith('#/')) { event.preventDefault(); navigateStudyPage(navigate, tab.to.slice(1)); } }}
                className={cn(
                  'qb-press inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold shadow-sm outline-none transition-all focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:text-sm',
                  'border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300',
                )}
              >
                <Icon size={15} className="shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
        <span aria-hidden="true" className="hidden h-5 w-px bg-slate-200 sm:block dark:bg-slate-700/80" />
        <div data-home-nav-actions className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {compactLeadActions}
          <NavStandardActions settingsItems={settingsItems} compact />
          {actions}
        </div>
      </div>
    </div>
  );
}

function isPlainClick(event) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.altKey && !event.ctrlKey && !event.shiftKey;
}

function NavTabs({ activeTab, onHome, vertical = false, onNavigate }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const navRef = useRef(null);
  const active = '#' + (activeTab || pathname);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false, animate: false });

  useLayoutEffect(() => {
    if (vertical) return undefined;
    const nav = navRef.current;
    if (!nav) return undefined;
    let frame = 0;
    const measure = (animateOnChange) => {
      const current = nav.querySelector('[aria-current="page"]');
      if (!current || !current.offsetWidth) {
        setIndicator(prev => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      const left = current.offsetLeft;
      const width = current.offsetWidth;
      setIndicator(prev => {
        if (prev.ready && prev.left === left && prev.width === width) return prev;
        return { left, width, ready: true, animate: animateOnChange && prev.ready };
      });
    };
    measure(true);
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (frame) window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          measure(false);
        });
      });
      observer.observe(nav);
      nav.querySelectorAll('a').forEach(link => observer.observe(link));
    }
    return () => {
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [active, vertical]);

  const showIndicator = !vertical && indicator.ready;
  return (
    <nav ref={navRef} aria-label="主导航" className={vertical ? 'flex flex-col gap-0.5' : 'no-scrollbar relative flex min-w-0 items-center gap-0.5 overflow-x-auto'}>
      {showIndicator && (
        <span
          aria-hidden="true"
          data-animate={indicator.animate ? 'true' : undefined}
          className="app-nav-tab-indicator"
          style={{ width: `${indicator.width}px`, transform: `translateX(${indicator.left}px)` }}
        />
      )}
      {TABS.map((tab) => {
        const isActive = tab.to === active;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.to}
            to={tab.to.replace(/^#/, '')}
            // 页面之间用视图过渡衔接：旧的淡出、新的淡入并轻微上移，不再硬切闪一下。

            onClick={event => {
              if (!isPlainClick(event)) return;
              onNavigate?.();
              if (tab.to === '#/' && onHome && pathname === '/') {
                event.preventDefault();
                onHome();
              } else if (tab.to.startsWith('#/') && tab.to.slice(1) !== pathname) {
                event.preventDefault();
                navigateStudyPage(navigate, tab.to.slice(1));
              }
            }}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
              vertical ? 'w-full gap-2.5 rounded-lg px-3' : 'relative z-[1] rounded-full px-2.5 sm:px-3',
              isActive
                ? (showIndicator ? 'text-slate-950 dark:text-white' : 'bg-slate-900/[.07] text-slate-950 dark:bg-white/[.12] dark:text-white')
                : 'text-slate-600 hover:bg-slate-900/[.04] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white',
            )}
          >
            {vertical && <Icon size={16} className="shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

// 题库页窄屏：折叠的全站导航浮层，不占据题库名称或工具区的宽度。
function CompactBankNavigation({ activeTab, onHome }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuStyle = useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign: 'left' });
  const { key } = useLocation();
  useEffect(() => { setOpen(false); }, [key]);
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    const media = window.matchMedia('(min-width: 900px)');
    const closeOnWide = () => { if (media.matches) setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    media.addEventListener('change', closeOnWide);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
      media.removeEventListener('change', closeOnWide);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div className="app-nav-bank-compact relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? '收起主导航' : '展开主导航'}
        aria-expanded={open}
        aria-controls={open ? 'compact-bank-navigation' : undefined}
        onClick={() => setOpen(value => !value)}
        className={ICON_BUTTON + ' app-nav-bank-toggle'}
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      {open && (
        <div ref={menuRef} id="compact-bank-navigation" style={menuStyle} className="app-menu absolute top-full z-[80] mt-2 w-44 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
          <Link to="/introduce" viewTransition onClick={close} aria-label="Qbank 产品介绍" className="mb-1 flex items-center gap-2 rounded-lg border-b border-slate-100 px-2 py-2 text-sm font-bold text-slate-900 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-800 dark:text-slate-100 dark:hover:bg-slate-800">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white"><BookOpen size={16} aria-hidden="true" /></span>
            <span>Qbank</span>
          </Link>
          <NavTabs activeTab={activeTab} onHome={onHome} vertical onNavigate={close} />
        </div>
      )}
    </div>
  );
}

// GitHub 入口：只显示图标，新窗口打开。
export function GitHubLink({ compact = false }) {
  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="GitHub 开源仓库"
      title="GitHub 开源仓库"
      className={(compact ? HOME_ICON_BUTTON : ICON_BUTTON) + ' no-underline'}
    >
      <GithubIcon size={compact ? 16 : 18} aria-hidden="true" />
    </a>
  );
}

// 站内反馈入口：宽屏常驻顶栏，窄屏收进设置菜单。
function NavFeedbackButton({ compact = false }) {
  const openFeedback = useFeedback();
  return (
    <button
      type="button"
      aria-label="问题与建议反馈"
      title="问题与建议反馈"
      onClick={event => openFeedback(event.currentTarget)}
      className={compact ? HOME_ICON_BUTTON : ICON_BUTTON}
    >
      <MessageSquarePlus size={compact ? 16 : 18} aria-hidden="true" />
    </button>
  );
}

// 主题与字号外观菜单：所有页面共用本机记录，切换后与其它入口同步。
function NavThemeMenu({ compact = false }) {
  const [mode, setMode] = useState(() => getThemeMode());
  const [fontScale, setFontScale] = useState(() => getFontScalePercent());
  useEffect(() => {
    const syncTheme = () => setMode(getThemeMode());
    const syncFontScale = () => setFontScale(getFontScalePercent());
    window.addEventListener('app_theme_changed', syncTheme);
    window.addEventListener(FONT_SCALE_CHANGED_EVENT, syncFontScale);
    return () => {
      window.removeEventListener('app_theme_changed', syncTheme);
      window.removeEventListener(FONT_SCALE_CHANGED_EVENT, syncFontScale);
    };
  }, []);
  const change = next => { applyThemeMode(next); setMode(next); };
  const changeFontScale = next => setFontScale(setFontScalePercent(next));
  const resetFontScale = () => setFontScale(resetFontScalePercent());
  return (
    <ThemeToggleButton
      mode={mode}
      onChange={change}
      fontScale={fontScale}
      onFontScaleChange={changeFontScale}
      onFontScaleReset={resetFontScale}
      compact={compact}
    />
  );
}

// 数据管理下拉：云端备份、云端恢复、导出、导入。仅在有完整学习数据的页面显示。
export function NavDataMenu({ dataMenu, compact = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuStyle = useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign: compact ? 'left' : 'right' });
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  const item = 'qb-press flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-900/[.05] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-200 dark:hover:bg-white/10';
  return (
    <div ref={rootRef} className="relative">
      <button ref={triggerRef} type="button" aria-label="数据管理" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)} className={compact ? HOME_ICON_BUTTON : ICON_BUTTON}>
        <Database size={compact ? 16 : 18} aria-hidden="true" />
      </button>
      {open && (
        <div ref={menuRef} role="menu" aria-label="数据管理" style={menuStyle} className="app-menu absolute top-full z-[80] mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); dataMenu.sync(); }} disabled={dataMenu.syncing || !dataMenu.cloudSync} className={item}>
            {dataMenu.syncing ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <UploadCloud size={16} aria-hidden="true" />}<span>云端备份</span>
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); dataMenu.restore(); }} disabled={dataMenu.restoring || !dataMenu.cloudSync} className={item}>
            {dataMenu.restoring ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <DownloadCloud size={16} aria-hidden="true" />}<span>云端恢复</span>
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); dataMenu.exportData(); }} className={item}><FileUp size={16} aria-hidden="true" /><span>导出数据</span></button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); dataMenu.importData(); }} className={item}><FileDown size={16} aria-hidden="true" /><span>导入数据</span></button>
          {!dataMenu.cloudSync && <p className="px-3 pb-1.5 pt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">云端备份与恢复需启用云同步，本地导入导出不受影响。</p>}
        </div>
      )}
    </div>
  );
}

// 设置菜单内所有操作共用同一套行样式，页面可追加自己的专属操作。
export const NAV_MENU_ITEM_CLASS = 'qb-press flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-slate-700 outline-none transition-colors hover:bg-slate-900/[.05] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-200 dark:hover:bg-white/10';

// 全站标准操作统一收纳在设置菜单中；settingsItems 用于承载当前页面独有的操作。
function NavSettingsMenu({ settingsItems, showCompactActions = false, fullscreenInMenu = false, compact = false }) {
  const nav = useNavActions();
  const installMode = useSyncExternalStore(subscribeInstallMode, getInstallMode, getInstallMode);
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname, search]);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuStyle = useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign: compact ? 'left' : 'right' });
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
  const openFeedback = useFeedback();
  const close = () => setOpen(false);
  const extraItems = typeof settingsItems === 'function' ? settingsItems({ close }) : settingsItems;
  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="设置"
        title="设置"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'nav-settings-menu' : undefined}
        onClick={() => setOpen(value => !value)}
        className={compact ? HOME_ICON_BUTTON : ICON_BUTTON}
      >
        <Settings size={compact ? 16 : 18} aria-hidden="true" />
      </button>
      {open && (
        <div ref={menuRef} id="nav-settings-menu" role="menu" aria-label="设置" style={menuStyle} className="app-menu absolute top-full z-[80] mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
          {nav?.openApiSettings && (
            <button type="button" role="menuitem" onClick={event => { close(); nav.openApiSettings(event.currentTarget); }} className={NAV_MENU_ITEM_CLASS}>
              <KeyRound size={16} aria-hidden="true" /><span>API 设置</span>
            </button>
          )}
          {nav?.refresh && (
            <button type="button" role="menuitem" onClick={() => { close(); nav.refresh(); }} disabled={nav.refreshing} aria-busy={nav.refreshing} title="联网获取新版，复用未变的资源，保留学习记录" className={NAV_MENU_ITEM_CLASS}>
              {nav.refreshing ? <Loader2 size={16} aria-hidden="true" className="animate-spin" /> : <CircleArrowUp size={16} aria-hidden="true" />}<span>{nav.refreshing ? '正在升级…' : '强制升级'}</span>
            </button>
          )}
          {extraItems}
          {showCompactActions && (
            <button type="button" role="menuitem" onClick={event => { close(); openFeedback(event.currentTarget); }} className={NAV_MENU_ITEM_CLASS}>
              <MessageSquarePlus size={16} aria-hidden="true" /><span>问题与建议反馈</span>
            </button>
          )}
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" role="menuitem" className={NAV_MENU_ITEM_CLASS + ' no-underline'}>
            <GithubIcon size={16} aria-hidden="true" /><span>GitHub 开源仓库</span>
          </a>
          {installMode !== 'none' && (
            <button type="button" role="menuitem" onClick={() => { close(); openPwaInstall(); }} className={NAV_MENU_ITEM_CLASS}>
              <Download size={16} aria-hidden="true" /><span>安装 Qbank</span>
            </button>
          )}
          {fullscreenInMenu && (
            <FullscreenButton className={NAV_MENU_ITEM_CLASS} size={16} withLabel menuItem />
          )}
          {showCompactActions && (
            <div className="my-1.5 border-t border-slate-100 pt-1 dark:border-slate-800">
              <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                <span>主题</span>
                <NavThemeMenu />
              </div>
            </div>
          )}
          {nav?.account && (
            <div className="my-1.5 border-t border-slate-100 pt-1 dark:border-slate-800">
              {nav.account.user ? (
                <button type="button" role="menuitem" onClick={() => { close(); nav.account.logout(); }} className={NAV_MENU_ITEM_CLASS + ' !text-red-600 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-950/40'}>
                  <LogOut size={16} aria-hidden="true" /><span>退出登录</span>
                </button>
              ) : (
                <button type="button" role="menuitem" onClick={() => { close(); nav.account.login(); }} className={NAV_MENU_ITEM_CLASS + ' text-blue-700 dark:text-blue-300'}>
                  <LogIn size={16} aria-hidden="true" /><span>登录</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// 宽屏外露全屏、主题与反馈；窄屏反馈、全屏与其他低频操作收进设置；GitHub 常驻设置菜单。
function useNavMedia(query) {
  const [matches, setMatches] = useState(() => (
    typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches)
  ));
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    if (media.addEventListener) {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, [query]);
  return matches;
}

function NavStandardActions({ settingsItems, compact = false }) {
  const wide = useNavMedia('(min-width: 1024px)');
  const fullscreenInline = useNavMedia('(min-width: 900px)');

  return (
    <>
      {wide && <NavFeedbackButton compact={compact} />}
      {wide && <NavThemeMenu compact={compact} />}
      <NavSettingsMenu settingsItems={settingsItems} showCompactActions={!wide} fullscreenInMenu={!fullscreenInline} compact={compact} />
      {fullscreenInline && <FullscreenButton className={compact ? HOME_ICON_BUTTON : ICON_BUTTON} size={compact ? 16 : 18} />}
    </>
  );
}

/**
 * 全局导航栏：所有页面显示同一组页签与同一组右侧入口，页面切换时导航栏不变。
 * - 详情页及带返回操作的页面统一在顶栏左侧显示返回按钮，窄屏也始终可见。
 * - 右侧高频入口始终外露；主题与 GitHub 根据屏幕宽度自适应外露或收进设置菜单，settingsItems 追加页面专属操作。
 */
// 导航栏渲染到 body 下的挂载点：#root 是滚动容器，放在它内部的背景模糊取不到页面内容。
function NavPortal({ children }) {
  const [host, setHost] = useState(null);
  useEffect(() => {
    let el = document.getElementById('app-nav-host');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-nav-host';
      document.body.appendChild(el);
    }
    setHost(el);
  }, []);
  return host ? createPortal(children, host) : null;
}

export function NavBar({ anchorRef = null, ...props }) {
  return <NavPortal><NavBarContent {...props} anchorRef={anchorRef} /></NavPortal>;
}

function getBankMenuItems(menuEl) {
  if (!menuEl) return [];
  return [...menuEl.querySelectorAll('[role="menuitemradio"], [role="menuitem"]')]
    .filter(el => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
}

function focusBankMenuItem(menuEl, mode) {
  const items = getBankMenuItems(menuEl);
  if (!items.length) return;
  if (mode === 'last') {
    items[items.length - 1].focus();
    return;
  }
  if (mode === 'selected') {
    const checked = items.find(el => el.getAttribute('aria-checked') === 'true');
    (checked || items[0]).focus();
    return;
  }
  items[0].focus();
}

// 课程主页中间的题库胶囊：点击展开“我的题库”快捷切换菜单，不再直接退出课程。
function BankSwitcherMenu({ currentBank }) {
  const [openKey, setOpenKey] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const navigate = useNavigate();
  const { key: locationKey, pathname, search } = useLocation();
  const menuScopeKey = `${locationKey}:${pathname}${search}:${currentBank?.id ?? ''}`;
  const open = openKey === menuScopeKey;

  const setOpen = nextValue => {
    setOpenKey(prev => {
      const isOpen = prev === menuScopeKey;
      const next = typeof nextValue === 'function' ? nextValue(isOpen) : nextValue;
      return next ? menuScopeKey : null;
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => {
      if (!rootRef.current?.contains(event.target)) setOpenKey(null);
    };
    const onFocusIn = event => {
      if (!rootRef.current?.contains(event.target)) setOpenKey(null);
    };
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpenKey(null);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const updatePosition = () => {
      const root = rootRef.current;
      const menu = menuRef.current;
      if (!root || !menu) return;
      const rect = root.getBoundingClientRect();
      const menuWidth = menu.offsetWidth;
      if (!menuWidth) return;
      const centerX = rect.left + rect.width / 2;
      const margin = 8;
      const idealLeft = centerX - menuWidth / 2;
      const idealRight = centerX + menuWidth / 2;
      const maxRight = window.innerWidth - margin;
      let shift = 0;
      if (idealLeft < margin) shift = margin - idealLeft;
      else if (idealRight > maxRight) shift = maxRight - idealRight;
      menu.style.left = `${Math.round(rect.width / 2 - menuWidth / 2 + shift)}px`;
      menu.style.setProperty('--menu-origin', 'top center');
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [open, currentBank?.banks?.length]);

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    const mode = pendingFocusRef.current;
    pendingFocusRef.current = null;
    focusBankMenuItem(menuRef.current, mode);
  }, [open]);

  const banks = Array.isArray(currentBank.banks) && currentBank.banks.length > 0
    ? currentBank.banks
    : [{
      id: currentBank.id ?? '__current__',
      name: currentBank.name,
      fullName: currentBank.fullName || currentBank.name,
    }];

  const isCurrentBank = bank => (
    currentBank.id
      ? bank.id === currentBank.id
      : (bank.id === '__current__' || bank.name === currentBank.name)
  );

  const handleTriggerKeyDown = event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) focusBankMenuItem(menuRef.current, 'first');
      else {
        pendingFocusRef.current = 'first';
        setOpen(true);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) focusBankMenuItem(menuRef.current, 'last');
      else {
        pendingFocusRef.current = 'last';
        setOpen(true);
      }
    }
  };

  const handleMenuKeyDown = event => {
    const items = getBankMenuItems(menuRef.current);
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex <= 0 ? items.length - 1 : currentIndex - 1)].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  };

  return (
    <div ref={rootRef} className={cn('app-nav-block app-nav-bank relative', open && 'z-[90]')} data-current-bank>
      <button
        ref={triggerRef}
        type="button"
        onClick={event => {
          if (!open && event.detail === 0) pendingFocusRef.current = 'selected';
          setOpen(value => !value);
        }}
        onKeyDown={handleTriggerKeyDown}
        title={currentBank.fullName || currentBank.name}
        aria-label={`切换题库：${currentBank.fullName || currentBank.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'nav-bank-switcher-menu' : undefined}
        className="qb-press flex h-9 w-full min-w-0 items-center justify-center gap-2 rounded-full px-3 text-slate-700 outline-none transition-colors hover:bg-slate-900/[.05] focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-200 dark:hover:bg-white/10"
      >
        <BookOpen size={16} className="app-nav-bank-icon shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        <span className="min-w-0 truncate text-sm font-semibold sm:text-[0.9375rem]">{currentBank.name}</span>
        <ChevronDown
          size={15}
          className={cn('shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          id="nav-bank-switcher-menu"
          role="menu"
          aria-label="快捷切换题库"
          onKeyDown={handleMenuKeyDown}
          style={{ left: 0 }}
          className="app-menu absolute top-full z-[80] mt-2 w-64 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95"
        >
          <div className="px-2.5 pb-1 pt-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
            我的题库
          </div>
          <div className="max-h-[min(60vh,20rem)] overflow-y-auto">
            {banks.map(bank => {
              const selected = isCurrentBank(bank);
              return (
                <button
                  key={bank.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  title={bank.fullName || bank.name}
                  onClick={() => {
                    setOpen(false);
                    if (!selected) currentBank.onSelect?.(bank.id);
                  }}
                  className={cn(
                    NAV_MENU_ITEM_CLASS,
                    selected && 'bg-blue-50/90 font-semibold text-blue-700 hover:bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950/60',
                  )}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                    {selected && <Check size={15} className="text-blue-600 dark:text-blue-400" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{bank.name}</span>
                </button>
              );
            })}
          </div>
          <hr className="my-1.5 border-slate-100 dark:border-slate-800" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              if (currentBank.onOpenSquare) currentBank.onOpenSquare();
              else navigateStudyPage(navigate, '/square');
            }}
            className={NAV_MENU_ITEM_CLASS}
          >
            <BookOpen size={15} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>前往题库广场</span>
          </button>
        </div>
      )}
    </div>
  );
}

function NavCenterTitle({ title }) {
  return (
    <div className="app-nav-block app-nav-bank app-nav-title-pill relative" data-nav-title>
      <div className="flex h-9 w-full min-w-0 items-center justify-center gap-2 rounded-full px-3 text-slate-900 dark:text-slate-100">
        {title}
      </div>
    </div>
  );
}

// 学习/模式页右侧的模式胶囊：点击展开学习模式快捷切换菜单。
function ModeSwitcherMenu({ modeSwitcher }) {
  const [openKey, setOpenKey] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const { key: locationKey, pathname, search } = useLocation();
  const menuScopeKey = `${locationKey}:${pathname}${search}:${modeSwitcher?.currentId ?? ''}`;
  const open = !modeSwitcher?.disabled && openKey === menuScopeKey;

  const setOpen = nextValue => {
    setOpenKey(prev => {
      const isOpen = prev === menuScopeKey;
      const next = typeof nextValue === 'function' ? nextValue(isOpen) : nextValue;
      return next ? menuScopeKey : null;
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = event => {
      if (!rootRef.current?.contains(event.target)) setOpenKey(null);
    };
    const onFocusIn = event => {
      if (!rootRef.current?.contains(event.target)) setOpenKey(null);
    };
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpenKey(null);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const updatePosition = () => {
      const root = rootRef.current;
      const menu = menuRef.current;
      if (!root || !menu) return;
      const rect = root.getBoundingClientRect();
      const menuWidth = menu.offsetWidth;
      if (!menuWidth) return;
      const centerX = rect.left + rect.width / 2;
      const margin = 8;
      const idealLeft = centerX - menuWidth / 2;
      const idealRight = centerX + menuWidth / 2;
      const maxRight = window.innerWidth - margin;
      let shift = 0;
      if (idealLeft < margin) shift = margin - idealLeft;
      else if (idealRight > maxRight) shift = maxRight - idealRight;
      menu.style.left = `${Math.round(rect.width / 2 - menuWidth / 2 + shift)}px`;
      menu.style.setProperty('--menu-origin', 'top center');
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [open, modeSwitcher?.options?.length]);

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    const mode = pendingFocusRef.current;
    pendingFocusRef.current = null;
    focusBankMenuItem(menuRef.current, mode);
  }, [open]);

  const options = Array.isArray(modeSwitcher?.options) ? modeSwitcher.options : [];
  const CurrentIcon = modeSwitcher?.icon;

  const handleTriggerKeyDown = event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (open) focusBankMenuItem(menuRef.current, 'first');
      else {
        pendingFocusRef.current = 'first';
        setOpen(true);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) focusBankMenuItem(menuRef.current, 'last');
      else {
        pendingFocusRef.current = 'last';
        setOpen(true);
      }
    }
  };

  const handleMenuKeyDown = event => {
    const items = getBankMenuItems(menuRef.current);
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex <= 0 ? items.length - 1 : currentIndex - 1)].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  };

  return (
    <div ref={rootRef} className={cn('app-nav-block app-nav-mode-pill relative', open && 'z-[90]')} data-nav-mode-switcher>
      <button
        ref={triggerRef}
        type="button"
        disabled={Boolean(modeSwitcher?.disabled)}
        onClick={event => {
          if (!open && event.detail === 0) pendingFocusRef.current = 'selected';
          setOpen(value => !value);
        }}
        onKeyDown={handleTriggerKeyDown}
        title={`切换学习模式：${modeSwitcher.label}`}
        aria-label={`切换学习模式：当前为${modeSwitcher.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? 'nav-mode-switcher-menu' : undefined}
        className="qb-press flex h-9 min-w-0 max-w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-slate-900 outline-none transition-colors hover:bg-slate-900/[.05] focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:cursor-not-allowed disabled:opacity-55 dark:text-slate-100 dark:hover:bg-white/10"
      >
        {CurrentIcon && <CurrentIcon size={15} className={cn('shrink-0', modeSwitcher.iconClass)} aria-hidden="true" />}
        <span className="min-w-0 truncate text-sm font-semibold sm:text-[0.9375rem]">{modeSwitcher.label}</span>
        <ChevronDown
          size={15}
          className={cn('shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          id="nav-mode-switcher-menu"
          role="menu"
          aria-label="切换学习模式"
          onKeyDown={handleMenuKeyDown}
          style={{ left: 0 }}
          className="app-menu absolute top-full z-[80] mt-2 w-52 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95"
        >
          <div className="px-2.5 pb-1 pt-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
            切换模式
          </div>
          <div className="max-h-[min(60vh,20rem)] overflow-y-auto">
            {options.map(option => {
              const selected = option.id === modeSwitcher.currentId;
              const OptionIcon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  disabled={Boolean(option.disabled && !selected)}
                  onClick={() => {
                    setOpen(false);
                    if (!selected && !option.disabled) modeSwitcher.onSelect?.(option.id);
                  }}
                  className={cn(
                    NAV_MENU_ITEM_CLASS,
                    selected && 'bg-blue-50/90 font-semibold text-blue-700 hover:bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950/60',
                    option.disabled && !selected && 'cursor-not-allowed opacity-45 hover:bg-transparent dark:hover:bg-transparent',
                  )}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                    {selected && <Check size={15} className="text-blue-600 dark:text-blue-400" />}
                  </span>
                  {OptionIcon && <OptionIcon size={15} className={cn('shrink-0', option.iconClass)} aria-hidden="true" />}
                  <span className="min-w-0 flex-1 truncate text-left">{option.label}</span>
                  {option.badge !== undefined && option.badge !== null && option.badge !== '' && (
                    <span className="shrink-0 text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">
                      {option.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function NavCenterGroup({ title, modeSwitcher, centerExtra }) {
  if (!modeSwitcher && !centerExtra) return <NavCenterTitle title={title} />;
  return (
    <div
      className="app-nav-center-group flex min-w-0 items-center gap-2"
      data-nav-center
      data-has-mode-switcher={modeSwitcher ? 'true' : undefined}
    >
      {modeSwitcher && <h1 className="sr-only">{modeSwitcher.heading || modeSwitcher.label}</h1>}
      {title && <NavCenterTitle title={title} />}
      {modeSwitcher && <ModeSwitcherMenu modeSwitcher={modeSwitcher} />}
      {centerExtra && (
        <div className="app-nav-block app-nav-center-extra shrink-0" data-nav-center-extra>
          {centerExtra}
        </div>
      )}
    </div>
  );
}

function NavBarContent({ title, modeSwitcher, centerExtra, back, currentBank, actions, leadActions, settingsItems, brandMeta, anchorRef, activeTab, onHome, hidden = false, layoutMode = 'normal' }) {
  const location = useLocation();
  const navRef = useRef(null);
  const mobileScrollHidden = useMobileNavVisibility(location.key, navRef);
  const hasCenterPill = Boolean(currentBank || title || modeSwitcher);
  const placement = useNavPlacement(anchorRef);
  const scrolled = placement.floating;
  const onBankBack = currentBank?.onBack || currentBank?.onSwitch;
  const resolvedBack = back
    ? {
        onClick: back.onClick,
        label: back.ariaLabel || back.label || '返回上一级',
        disabled: Boolean(back.disabled),
      }
    : (currentBank && onBankBack
        ? { onClick: onBankBack, label: '返回上一级', disabled: false }
        : null);
  const anchorVisible = anchorRef ? Boolean(placement.ready && placement.floating) : undefined;
  const navStyle = hidden ? { display: 'none' } : anchorRef ? {
    '--app-nav-top': `${placement.top ?? 0}px`,
  } : undefined;
  return (
    <header ref={navRef} data-app-nav data-scroll-hidden={mobileScrollHidden ? 'true' : undefined} data-nav-hidden={hidden ? 'true' : undefined} data-layout-mode={layoutMode} data-anchor-mode={anchorRef ? 'true' : undefined} data-anchor-visible={anchorRef ? (anchorVisible ? 'true' : 'false') : undefined} data-scrolled={scrolled ? 'true' : 'false'} className={cn('app-nav', brandMeta && 'app-nav--with-meta', hasCenterPill && 'app-nav--with-bank')} style={navStyle}>
      <div className="app-container flex items-center justify-between gap-2 sm:gap-3">
        {/* 左侧全站导航独立成块；当前题库或页面标题由中间胶囊承载。 */}
        <div className={cn('app-nav-block app-nav-primary flex min-w-0 flex-initial items-center gap-1 sm:gap-2 md:flex-none', brandMeta && 'app-nav-primary--with-meta')}>
          {resolvedBack && (
            <button
              type="button"
              onClick={() => resolvedBack.onClick?.()}
              disabled={resolvedBack.disabled}
              aria-label={resolvedBack.label}
              title={resolvedBack.label}
              className={ICON_BUTTON + ' app-nav-back app-nav-bank-back'}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
          )}
          {hasCenterPill && <CompactBankNavigation activeTab={activeTab} onHome={onHome} />}
          <div className={cn('app-nav-brand flex min-w-0 flex-col items-start justify-center', brandMeta && 'app-nav-brand--with-meta')}>
            <Link
              to="/introduce"

              aria-label="Qbank 产品介绍"
              title="Qbank 产品介绍"
              className="qb-press group inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full outline-none transition-colors hover:bg-slate-900/[.04] focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:hover:bg-white/[.06]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors group-hover:bg-blue-700 dark:group-hover:bg-blue-500">
                <BookOpen size={16} aria-hidden="true" />
              </span>
              <span className="hidden text-[0.9375rem] font-bold tracking-tight text-slate-950 sm:inline dark:text-slate-50">Qbank</span>
            </Link>
            {brandMeta && <div className="app-nav-brand-meta">{brandMeta}</div>}
          </div>

          {/* 所有普通页面保留四个主导航页签。 */}
          <div className="app-nav-tabs min-w-0 flex flex-initial items-center md:flex-none">
            <NavTabs activeTab={activeTab} onHome={onHome} />
          </div>
        </div>

        {currentBank ? <BankSwitcherMenu currentBank={currentBank} /> : ((title || modeSwitcher) ? <NavCenterGroup title={title} modeSwitcher={modeSwitcher} centerExtra={centerExtra} /> : null)}

        {/* 右侧工具独立悬浮；不再与品牌导航连成一条长胶囊。 */}
        <div className="app-nav-block app-nav-tools relative ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          {leadActions}
          <NavStandardActions settingsItems={settingsItems} />
          {actions}
        </div>
      </div>
    </header>
  );
}
