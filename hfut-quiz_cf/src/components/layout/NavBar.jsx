import { cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { navigateStudyPage } from '../../utils/studyNavigation.js';
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Database, Download, DownloadCloud, FileDown, FileUp, Github, House, KeyRound, Loader2, LogIn, LogOut, Menu, RefreshCw, Settings, UploadCloud } from 'lucide-react';
import { FullscreenButton } from '../FullscreenButton';
import { getInstallMode, openPwaInstall, subscribeInstallMode } from '../../utils/pwaInstall.js';
import { ICON_BUTTON, cn } from '../ui/styles.js';
import { ThemeToggleButton } from '../ui/Button.jsx';
import { useViewportMenuStyle } from '../ui/useViewportMenuStyle.js';
import { useNavActions } from './NavActionsContext.jsx';
import { getThemeMode, setThemeMode as applyThemeMode } from '../../utils/theme.js';

export const GITHUB_URL = 'https://github.com/Junpgle/HFUT---Innovation-and-Entrepreneurship-Question-Bank';
// 导航页签：宽窄屏共用同一标签，窄屏通过间距适配。
const TABS = [
  { to: '#/', label: '首页', icon: House },
  { to: '#/square', label: '题库', icon: BookOpen },
  { to: '#/report', label: '数据', icon: Database },
  { to: '#/account', label: '账号', icon: KeyRound },
];

const HOME_ICON_BUTTON = 'qb-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm outline-none transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40 dark:hover:text-blue-300';
const CRUMB_BUTTON = 'qb-press inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-slate-600 outline-none transition-colors hover:bg-slate-900/[.06] hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white';

// 普通页面滚动超过阈值后显示悬浮底色；首页则跟随文档中的导航占位，
// 占位完全滚出视口后再吸附到顶部。
function useNavPlacement(anchorRef, threshold = 100) {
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
        const floating = viewport.scrollTop > threshold;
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
  }, [anchorRef, threshold]);
  return placement;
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
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
        <nav aria-label="首页快捷导航" data-home-nav-pages className="flex flex-wrap items-center gap-2">
          {homeTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to.replace(/^#/, '')}

                onClick={event => { if (tab.to === '#/square' && isPlainClick(event)) { event.preventDefault(); navigateStudyPage(navigate, '/square'); } }}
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
  const active = '#' + (activeTab || pathname);
  return (
    <nav aria-label="主导航" className={vertical ? 'flex flex-col gap-0.5' : 'no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto'}>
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
              } else if ((pathname === '/square' && tab.to === '#/') || (pathname === '/' && tab.to === '#/square')) {
                event.preventDefault();
                navigateStudyPage(navigate, tab.to.slice(1));
              }
            }}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60',
              vertical ? 'w-full gap-2.5 rounded-lg px-3' : 'rounded-full px-2.5 sm:px-3',
              isActive
                ? 'bg-slate-900/[.07] text-slate-950 dark:bg-white/[.12] dark:text-white'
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
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white"><BookOpen size={16} aria-hidden="true" /></span>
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
      <Github size={compact ? 16 : 18} aria-hidden="true" />
    </a>
  );
}

// 主题菜单：所有页面共用本机记录，切换后与其它入口同步。
function NavThemeMenu({ compact = false }) {
  const [mode, setMode] = useState(() => getThemeMode());
  useEffect(() => {
    const sync = () => setMode(getThemeMode());
    window.addEventListener('app_theme_changed', sync);
    return () => window.removeEventListener('app_theme_changed', sync);
  }, []);
  const change = next => { applyThemeMode(next); setMode(next); };
  return <ThemeToggleButton mode={mode} onChange={change} compact={compact} />;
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
            <button type="button" role="menuitem" onClick={() => { close(); nav.refresh(); }} disabled={nav.refreshing} aria-busy={nav.refreshing} title="重新获取网站资源和内置题库，不删除学习记录" className={NAV_MENU_ITEM_CLASS}>
              <RefreshCw size={16} aria-hidden="true" className={nav.refreshing ? 'animate-spin' : undefined} /><span>{nav.refreshing ? '正在更新…' : '强制刷新'}</span>
            </button>
          )}
          {extraItems}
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
              <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" role="menuitem" className={NAV_MENU_ITEM_CLASS + ' no-underline'}>
                <Github size={16} aria-hidden="true" /><span>GitHub 开源仓库</span>
              </a>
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

// 宽屏外露全屏、主题/GitHub；窄屏全屏与其他低频操作收进设置。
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
      {wide && <NavThemeMenu compact={compact} />}
      {fullscreenInline && <FullscreenButton className={compact ? HOME_ICON_BUTTON : ICON_BUTTON} size={compact ? 16 : 18} />}
      {wide && <GitHubLink compact={compact} />}
      <NavSettingsMenu settingsItems={settingsItems} showCompactActions={!wide} fullscreenInMenu={!fullscreenInline} compact={compact} />
    </>
  );
}

/**
 * 全局导航栏：所有页面显示同一组页签与同一组右侧入口，页面切换时导航栏不变。
 * - 详情页始终保留主导航；窄屏把课程标题和返回操作移入页面内容。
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

function NavBarContent({ title, back, currentBank, actions, leadActions, settingsItems, brandMeta, anchorRef, activeTab, onHome, hidden = false, layoutMode = 'normal' }) {
  const placement = useNavPlacement(anchorRef);
  const scrolled = placement.floating;
  const isDetail = Boolean(back || title);
  const navStyle = hidden ? { display: 'none' } : anchorRef ? {
    '--app-nav-top': `${placement.top ?? 0}px`,
    visibility: placement.ready && placement.floating ? 'visible' : 'hidden',
  } : undefined;
  return (
    <header data-app-nav data-nav-hidden={hidden ? 'true' : undefined} data-layout-mode={layoutMode} data-anchor-mode={anchorRef ? 'true' : undefined} data-scrolled={scrolled ? 'true' : 'false'} className={cn('app-nav', brandMeta && 'app-nav--with-meta', currentBank && 'app-nav--with-bank')} style={navStyle}>
      <div className="app-container flex items-center justify-between gap-2 sm:gap-3">
        {/* 左侧全站导航独立成块；当前题库由中间胶囊承载。 */}
        <div className={cn('app-nav-block app-nav-primary flex min-w-0 flex-1 items-center gap-2 md:flex-none', brandMeta && 'app-nav-primary--with-meta')}>
          {currentBank && <CompactBankNavigation activeTab={activeTab} onHome={onHome} />}
          <div className={cn('app-nav-brand flex min-w-0 flex-col items-start justify-center', brandMeta && 'app-nav-brand--with-meta')}>
            <Link
              to="/introduce"

              aria-label="Qbank 产品介绍"
              title="Qbank 产品介绍"
              className="qb-press inline-flex h-10 shrink-0 items-center gap-2 rounded-lg pr-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
                <BookOpen size={16} aria-hidden="true" />
              </span>
              <span className="hidden text-[15px] font-bold tracking-tight text-slate-950 sm:inline dark:text-slate-50">Qbank</span>
            </Link>
            {brandMeta && <div className="app-nav-brand-meta">{brandMeta}</div>}
          </div>

          {/* 所有普通页面保留四个主导航页签。 */}
          <div className="app-nav-tabs min-w-0 flex flex-1 items-center md:flex-none">
            <NavTabs activeTab={activeTab} onHome={onHome} />
          </div>

          {isDetail && (back || title) && (
            <>
              <ChevronRight size={14} className="hidden shrink-0 text-slate-400 lg:block dark:text-slate-500" aria-hidden="true" />
              {back ? (
                <button type="button" onClick={back.onClick} className={CRUMB_BUTTON + ' app-nav-crumb hidden lg:inline-flex'}>
                  <ChevronLeft size={16} aria-hidden="true" />
                  {back.label}
                </button>
              ) : (
                <div className="hidden min-w-0 items-center gap-2 lg:flex">{title}</div>
              )}
            </>
          )}
        </div>

        {currentBank && (
          <div className="app-nav-block app-nav-bank" data-current-bank>
            <button
              type="button"
              onClick={() => currentBank.onSwitch()}
              title={currentBank.fullName || currentBank.name}
              aria-label={`切换题库：${currentBank.fullName || currentBank.name}`}
              className="qb-press flex h-9 w-full min-w-0 items-center justify-center gap-2 rounded-full px-3 text-slate-700 outline-none transition-colors hover:bg-slate-900/[.05] focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <BookOpen size={16} className="app-nav-bank-icon shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span className="min-w-0 truncate text-sm font-semibold sm:text-[15px]">{currentBank.name}</span>
              <ChevronDown size={15} className="shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            </button>
          </div>
        )}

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
