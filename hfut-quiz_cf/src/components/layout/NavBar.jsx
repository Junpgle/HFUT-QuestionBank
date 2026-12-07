import { cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, ChevronLeft, ChevronRight, Database, DownloadCloud, FileDown, FileUp, Github, Info, KeyRound, Loader2, LogIn, LogOut, RefreshCw, Settings, UploadCloud } from 'lucide-react';
import { FullscreenButton } from '../FullscreenButton';
import { ICON_BUTTON, cn } from '../ui/styles.js';
import { ThemeToggleButton } from '../ui/Button.jsx';
import { useNavActions } from './NavActionsContext.jsx';
import { getThemeMode, setThemeMode as applyThemeMode } from '../../utils/theme.js';

export const GITHUB_URL = 'https://github.com/Junpgle/HFUT---Innovation-and-Entrepreneurship-Question-Bank';
// 导航页签：手机上用更短的写法，保证单行排下。
const TABS = [
  { to: '#/', label: '题库', icon: BookOpen },
  { to: '#/report', label: '数据', icon: Database },
  { to: '#/account', label: '账号', icon: KeyRound },
  { to: '#/about', label: '关于', icon: Info },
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

function HomeNavButtons({ anchorRef, leadActions, actions, settingsItems }) {
  // 首页本身就是题库入口，因此左侧只保留其他三个页面的快捷入口。
  const homeTabs = TABS.filter(tab => tab.to !== '#/');
  // 工具按钮紧跟页面入口，集中在左侧；不把它们推到页面最右端。
  const compactLeadActions = isValidElement(leadActions)
    ? cloneElement(leadActions, { compact: true })
    : leadActions;
  return (
    <div ref={anchorRef} data-home-nav-buttons className="app-container py-2.5 sm:py-3">
      <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2">
        <nav aria-label="首页快捷导航" className="flex flex-wrap items-center gap-2">
          {homeTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to.replace(/^#/, '')}
                viewTransition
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
        <div data-home-nav-actions className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {compactLeadActions}
          <NavStandardActions settingsItems={settingsItems} compact />
          {actions}
        </div>
      </div>
    </div>
  );
}

function NavTabs() {
  const { pathname } = useLocation();
  const active = `#${pathname === '/' ? '/' : pathname}`;
  return (
    <nav aria-label="主导航" className="no-scrollbar flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {TABS.map((tab) => {
        const isActive = tab.to === active;
        return (
          <Link
            key={tab.to}
            to={tab.to.replace(/^#/, '')}
            // 页面之间用视图过渡衔接：旧的淡出、新的淡入并轻微上移，不再硬切闪一下。
            viewTransition
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center rounded-full px-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:px-3',
              isActive
                ? 'bg-slate-900/[.07] text-slate-950 dark:bg-white/[.12] dark:text-white'
                : 'text-slate-600 hover:bg-slate-900/[.04] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[.06] dark:hover:text-white',
            )}
          >
            <span className="sm:hidden">{tab.short || tab.label}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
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

// 数据管理下拉：云端备份、云端恢复、导出、导入。只在提供数据的页面（首页）显示。
export function NavDataMenu({ dataMenu, compact = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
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
        <div role="menu" aria-label="数据管理" className="app-menu absolute right-0 top-full z-[80] mt-2 w-60 rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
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
function NavSettingsMenu({ settingsItems, showCompactActions = false, compact = false }) {
  const nav = useNavActions();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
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
        <div id="nav-settings-menu" role="menu" aria-label="设置" className="app-menu absolute right-0 top-full z-[80] mt-2 w-60 rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95">
          {nav?.openApiSettings && (
            <button type="button" role="menuitem" onClick={event => { close(); nav.openApiSettings(event.currentTarget); }} className={NAV_MENU_ITEM_CLASS}>
              <KeyRound size={16} aria-hidden="true" /><span>API 设置</span>
            </button>
          )}
          {nav?.refresh && (
            <button type="button" role="menuitem" onClick={() => { close(); nav.refresh(); }} title="重新获取网站资源和内置题库，不删除学习记录" className={NAV_MENU_ITEM_CLASS}>
              <RefreshCw size={16} aria-hidden="true" /><span>强制刷新</span>
            </button>
          )}
          {extraItems}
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

// 导航栏按可用宽度收纳低频入口：宽屏外露主题/GitHub，窄屏收进设置；全屏始终快捷可用。
function NavStandardActions({ settingsItems, compact = false }) {
  const [wide, setWide] = useState(() => (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(min-width: 1024px)').matches)
  ));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(media.matches);
    update();
    if (media.addEventListener) {
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  return (
    <>
      {wide && <NavThemeMenu compact={compact} />}
      <FullscreenButton className={compact ? HOME_ICON_BUTTON : ICON_BUTTON} size={compact ? 16 : 18} />
      {wide && <GitHubLink compact={compact} />}
      <NavSettingsMenu settingsItems={settingsItems} showCompactActions={!wide} compact={compact} />
    </>
  );
}

/**
 * 全局导航栏：所有页面显示同一组页签与同一组右侧入口，页面切换时导航栏不变。
 * - 详情页在桌面端把返回键与标题追加在页签之后；手机端隐藏页签，用返回键回退。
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

export function NavBar({ floatingAfterAnchor = false, ...props }) {
  const anchorRef = useRef(null);
  return (
    <>
      {floatingAfterAnchor && <HomeNavButtons anchorRef={anchorRef} leadActions={props.leadActions} actions={props.actions} settingsItems={props.settingsItems} />}
      <NavPortal>
        <NavBarContent {...props} anchorRef={floatingAfterAnchor ? anchorRef : null} />
      </NavPortal>
    </>
  );
}

function NavBarContent({ title, back, actions, leadActions, settingsItems, brandMeta, anchorRef }) {
  const placement = useNavPlacement(anchorRef);
  const scrolled = placement.floating;
  const isDetail = Boolean(back || title);
  const navStyle = anchorRef ? {
    '--app-nav-top': `${placement.top ?? 0}px`,
    visibility: placement.ready && placement.floating ? 'visible' : 'hidden',
  } : undefined;
  return (
    <header data-app-nav data-anchor-mode={anchorRef ? 'true' : undefined} data-scrolled={scrolled ? 'true' : 'false'} className={cn('app-nav', brandMeta && 'app-nav--with-meta')} style={navStyle}>
      <div className="app-container flex h-[52px] items-center justify-between gap-2 sm:gap-3">
        {/* 左侧品牌与主导航独立成块；题库首页在品牌下方展示欢迎语和版本号。 */}
        <div className={cn('app-nav-block app-nav-primary flex min-w-0 flex-1 items-center gap-2 rounded-full px-2 py-1 md:flex-none md:px-3', brandMeta && 'app-nav-primary--with-meta')}>
          <div className={cn('app-nav-brand flex min-w-0 flex-col items-start justify-center', brandMeta && 'app-nav-brand--with-meta')}>
            <a
              href="#/"
              aria-label="返回首页"
              onClick={event => { if (isDetail) return; const viewport = document.getElementById('root'); if (viewport) { event.preventDefault(); viewport.scrollTo({ top: 0, behavior: 'smooth' }); } }}
              className="qb-press inline-flex h-10 shrink-0 items-center gap-2 rounded-lg pr-1 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
                <BookOpen size={16} aria-hidden="true" />
              </span>
              <span className="hidden text-[15px] font-bold tracking-tight text-slate-950 sm:inline dark:text-slate-50">Qbank</span>
            </a>
            {brandMeta && <div className="app-nav-brand-meta">{brandMeta}</div>}
          </div>

          {/* 页签在手机端给详情页让出空间，桌面端始终显示。 */}
          <div className={isDetail ? 'hidden min-w-0 items-center md:flex' : 'min-w-0 flex flex-1 items-center md:flex-none'}>
            <NavTabs />
          </div>

          {isDetail && (back || title) && (
            <>
              <ChevronRight size={14} className="hidden shrink-0 text-slate-400 md:block dark:text-slate-500" aria-hidden="true" />
              {back ? (
                <button type="button" onClick={back.onClick} className={CRUMB_BUTTON}>
                  <ChevronLeft size={16} aria-hidden="true" />
                  {back.label}
                </button>
              ) : (
                <div className="flex min-w-0 items-center gap-2">{title}</div>
              )}
            </>
          )}
        </div>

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
