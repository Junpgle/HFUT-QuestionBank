import { useContext, useEffect, useLayoutEffect, useRef, useState, useCallback, Suspense } from 'react';
import { api } from '../../api.js';
import { ConsentGate } from '../ConsentGate.jsx';
import { RouteLoading } from '../RouteFallbacks.jsx';
import { legacySquareDestination } from '../../utils/studyNavigation.js';
import { useSharedModalTransition } from '../../utils/studyMotion.js';
import { createModalLoader, useModalModule } from '../usePreloadedLazy.js';
import { applyTheme, getThemeMode, initThemeListener, destroyThemeListener } from '../../utils/theme.js';
import { applyFontScalePercent, FONT_SCALE_CHANGED_EVENT, FONT_SCALE_STORAGE_KEY, getFontScalePercent } from '../../utils/fontScale.js';
import { Outlet, useLocation } from 'react-router-dom';
import { NavBar, HomeNavButtons } from './NavBar.jsx';
import { NavActionsProvider, useNavActions } from './NavActionsContext.jsx';
import { StandaloneNavActions } from './StandaloneNavActions.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import { BackToTop } from './BackToTop.jsx';
import { useScrollReveal } from './useScrollReveal.js';
import { DonationContext } from '../DonationContext.js';
import { FeedbackContext } from '../FeedbackContext.js';
import { FeedbackDialogShell, FeedbackLoadingBody } from '../FeedbackLoadingDialog.jsx';
import { LazyModalLoading } from '../LazyModalLoading.jsx';
import { createPageChromeStore, PageChromeContext, usePageChrome } from './pageChromeContext.js';

const donationModalLoader = createModalLoader(() => import('../DonationModal.jsx').then(m => ({ default: m.DonationModal })));
const feedbackModalLoader = createModalLoader(() => import('../FeedbackModal.jsx').then(m => ({ default: m.FeedbackModal })));

// 首页小按钮组是同一套导航配置的内联投影，不创建第二个悬浮导航。
export function PageNav({ floatingAfterAnchor = false, navActions, ...props }) {
  const store = useContext(PageChromeContext);
  const owner = useRef(Symbol('page-chrome'));
  const anchorRef = useRef(null);
  const defaults = useNavActions();
  useLayoutEffect(() => {
    store.publish(owner.current, { ...props, navActions, anchorRef: floatingAfterAnchor ? anchorRef : null });
  });
  useLayoutEffect(() => {
    const token = owner.current;
    return () => store.clear(token);
  }, [store]);
  if (!floatingAfterAnchor) return null;
  return (
    <NavActionsProvider value={{ ...defaults, ...navActions }}>
      <HomeNavButtons anchorRef={anchorRef} leadActions={props.leadActions} actions={props.actions} settingsItems={props.settingsItems} />
    </NavActionsProvider>
  );
}
function GlobalNavigation() {
  const { navActions, ...props } = usePageChrome();
  const defaults = useNavActions();
  return <NavActionsProvider value={{ ...defaults, ...navActions }}><NavBar {...props} /></NavActionsProvider>;
}
function GlobalFooter({ onOpenDonation, onOpenFeedback }) {
  const { layoutMode, hidden, footerAccount = true } = usePageChrome();
  const { pathname } = useLocation();
  if (layoutMode === 'full' || hidden) return null;
  return <><SiteFooter account={footerAccount} onOpenDonation={onOpenDonation} onOpenFeedback={onOpenFeedback} /><BackToTop key={pathname} /></>;
}
// 独立于路由 Outlet 的学习工作区：首次访问才初始化，普通切页不卸载数据容器。
// 隐藏时组件主动返回 null，避免不可见弹窗、键盘事件或私有题库明文 DOM 残留。
function ProtectedWorkspace({ StudyComponent, ReportComponent }) {
  const { pathname, search } = useLocation();
  const studyActive = (pathname === '/' || pathname === '/square') && !(pathname === '/' && legacySquareDestination(search));
  const isSquare = pathname === '/square';
  const reportActive = pathname === '/report';
  const active = studyActive || reportActive;
  const [visited, setVisited] = useState(() => ({ study: studyActive, report: reportActive }));
  const [epoch, setEpoch] = useState(0);
  const identity = useRef(String(api.getCurrentUser()?.id ?? 'guest'));
  // Render-phase update: 首次进入直接渲染，不引入空白中间帧。
  if ((studyActive && !visited.study) || (reportActive && !visited.report)) {
    setVisited({study: visited.study || studyActive, report: visited.report || reportActive});
  }
  useEffect(() => {
    const reset = () => {
      setVisited({study: false, report: false});
      setEpoch(value => value + 1);
    };
    const onStorage = event => {
      if (event.key !== null && !['auth_token','user_info'].includes(event.key)) return;
      const next = String(api.getCurrentUser()?.id ?? 'guest');
      if (next !== identity.current) { identity.current = next; reset(); }
    };
    const updateIdentity = () => { identity.current = String(api.getCurrentUser()?.id ?? 'guest'); };
    window.addEventListener('qbank:reset-workspace', reset);
    window.addEventListener('app_user_changed', updateIdentity);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('qbank:reset-workspace', reset);
      window.removeEventListener('app_user_changed', updateIdentity);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  useLayoutEffect(() => { identity.current = String(api.getCurrentUser()?.id ?? 'guest'); }, [pathname]);
  if (!visited.study && !visited.report && !active) return null;
  return (
    <ConsentGate key={epoch} active={active}>
      <ProtectedPages StudyComponent={StudyComponent} ReportComponent={ReportComponent}
        showStudy={visited.study || studyActive} showReport={visited.report || reportActive}
        studyActive={studyActive} reportActive={reportActive} isSquare={isSquare} />
    </ConsentGate>
  );
}

// 授权通过后再计算报表缓存键，防止首次授权补全时把报表误判为另一个缓存。
function ProtectedPages({StudyComponent, ReportComponent, showStudy, showReport, studyActive, reportActive, isSquare}) {
  const [user, setUser] = useState(() => api.getCurrentUser());
  useEffect(() => {
    const sync = () => {
      const next=api.getCurrentUser();
      setUser(prev => JSON.stringify(prev)===JSON.stringify(next)?prev:next);
    };
    sync();
    window.addEventListener('app_user_changed', sync);
    return () => window.removeEventListener('app_user_changed', sync);
  }, [studyActive, reportActive]);
  const reportKey = String(user?.id ?? 'guest') + ':' + Boolean(user?.privacy?.cloudSync);
  return <>
    {showStudy && <Suspense fallback={studyActive ? (
      <RouteLoading
        loadKey="study"
        resource={isSquare ? '题库广场' : '学习工作区'}
        detail={isSquare ? '正在加载题库广场核心组件与依赖资源…' : '正在加载刷题工作区核心组件与本地数据模块…'}
      />
    ) : null}>
      <StudyComponent active={studyActive} />
    </Suspense>}
    {showReport && <Suspense fallback={reportActive ? (
      <RouteLoading
        loadKey="report"
        resource="学习报表"
        detail="正在加载学习统计报表与图表组件…"
      />
    ) : null}>
      <ReportComponent key={reportKey} active={reportActive} user={user} />
    </Suspense>}
  </>;
}

function useRouteScroll() {
  const { pathname } = useLocation();
  const positions = useRef(new Map());
  const path = useRef(pathname);
  const [visit, setVisit] = useState(() => ({ pathname, revisited: false, seen: new Set([pathname]) }));
  if (visit.pathname !== pathname) {
    const revisited = visit.seen.has(pathname);
    const seen = revisited ? visit.seen : new Set(visit.seen).add(pathname);
    setVisit({ pathname, revisited, seen });
  }
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    const previous = path.current;
    if (previous !== pathname) {
      path.current = pathname;
      root.scrollTo({ top: positions.current.get(pathname) || 0, left: 0, behavior: 'instant' });
      // 已在视口内的内容立即恢复可见；未到达的卡片继续正常滚动浮出。
      if (positions.current.has(pathname)) {
        const viewport = root.getBoundingClientRect();
        root.querySelectorAll('.qbank-reveal, .qbank-bank-card-reveal').forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.height && rect.bottom > viewport.top && rect.top < viewport.bottom) el.classList.add('is-visible');
        });
      }
    }
    if(!positions.current.has(pathname))positions.current.set(pathname,root.scrollTop);
    const save = () => positions.current.set(pathname, root.scrollTop);
    const reset = () => {
      positions.current.clear();
      setVisit(prev => ({ pathname: prev.pathname, revisited: false, seen: new Set([prev.pathname]) }));
    };
    root.addEventListener('scroll', save, {passive:true});
    window.addEventListener('qbank:reset-workspace', reset);
    return () => {
      root.removeEventListener('scroll', save);
      window.removeEventListener('qbank:reset-workspace', reset);
    };
  }, [pathname]);
  return visit.revisited;
}

export function AppLayout({ StudyComponent, ReportComponent }) {
  const [store] = useState(createPageChromeStore);
  const [donationOpen, setDonationOpen] = useState(false);
  const donationTransition = useSharedModalTransition();
  const [donationModule, setDonationModule, donationLoader] = useModalModule(donationOpen, donationModalLoader, {
    silentError: true,
    waitForTransition: donationTransition.waitForTransition,
  });
  const DonationModal = donationModule?.default;
  const openDonation = useCallback(eventOrEl => {
    const triggerEl = eventOrEl?.currentTarget || (eventOrEl instanceof HTMLElement ? eventOrEl : null);
    donationTransition.open(
      triggerEl,
      () => setDonationOpen(true),
      { preload: donationModalLoader, setModule: setDonationModule, immediate: true },
    );
  }, [donationTransition, setDonationModule]);
  const closeDonation = useCallback(() => {
    donationTransition.close(() => setDonationOpen(false));
  }, [donationTransition]);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackModule, setFeedbackModule, feedbackLoader] = useModalModule(feedbackOpen, feedbackModalLoader, { silentError: true });
  const FeedbackModal = feedbackModule?.default;
  const feedbackTransition = useSharedModalTransition({ dialog: true, panelSelector: '[data-qbank-feedback-dialog]' });
  const openFeedback = useCallback(eventOrEl => {
    if (feedbackOpen) return;
    const triggerEl = eventOrEl?.currentTarget || (eventOrEl instanceof HTMLElement ? eventOrEl : null);
    const readyModule = feedbackModalLoader.getModule();
    const alreadyReady = Boolean(readyModule || feedbackModule);
    if (!alreadyReady) {
      feedbackModalLoader.load().catch(() => {});
    }
    feedbackTransition.open(
      triggerEl,
      () => {
        if (readyModule && !feedbackModule) setFeedbackModule(readyModule);
        setFeedbackOpen(true);
      },
    );
  }, [feedbackOpen, feedbackModule, feedbackTransition, setFeedbackModule]);
  const closeFeedback = useCallback(() => {
    if (feedbackBusy) return;
    feedbackTransition.close(() => {
      setFeedbackOpen(false);
      setFeedbackBusy(false);
    });
  }, [feedbackBusy, feedbackTransition]);
  useScrollReveal();
  const revisited = useRouteScroll();
  useEffect(() => {
    applyTheme(getThemeMode());
    initThemeListener();
    applyFontScalePercent(getFontScalePercent());
    const onStorage = event => {
      if (event.key !== FONT_SCALE_STORAGE_KEY) return;
      const next = applyFontScalePercent(getFontScalePercent());
      window.dispatchEvent(new CustomEvent(FONT_SCALE_CHANGED_EVENT, { detail: next }));
    };
    window.addEventListener('storage', onStorage);
    return () => {
      destroyThemeListener();
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return (
    <StandaloneNavActions>
      <PageChromeContext.Provider value={store}>
        <DonationContext.Provider value={openDonation}>
          <FeedbackContext.Provider value={openFeedback}>
            <div className="qbank-global-layout flex min-h-screen w-full flex-col" data-route-revisit={revisited ? 'true' : undefined}>
              <GlobalNavigation />
              <ProtectedWorkspace StudyComponent={StudyComponent} ReportComponent={ReportComponent} />
              <Outlet />
              <GlobalFooter onOpenDonation={openDonation} onOpenFeedback={openFeedback} />
            </div>
            {donationOpen && (DonationModal ? (
              <div className="contents" data-qbank-swap-instant={donationLoader.fromLoading ? 'true' : undefined}>
                <DonationModal open={donationOpen} onClose={closeDonation} />
              </div>
            ) : (
              <LazyModalLoading
                title="请开发者喝杯咖啡"
                size="md"
                error={donationLoader.error}
                onRetry={donationLoader.retry}
                onClose={closeDonation}
              />
            ))}
            {feedbackOpen && (
              <FeedbackDialogShell
                open={feedbackOpen}
                busy={feedbackBusy}
                loading={!FeedbackModal && !feedbackLoader.error}
                onClose={closeFeedback}
              >
                {FeedbackModal ? (
                  <FeedbackModal
                    open={feedbackOpen}
                    onClose={closeFeedback}
                    onBusyChange={setFeedbackBusy}
                  />
                ) : (
                  <FeedbackLoadingBody
                    error={feedbackLoader.error}
                    onRetry={feedbackLoader.retry}
                  />
                )}
              </FeedbackDialogShell>
            )}
          </FeedbackContext.Provider>
        </DonationContext.Provider>
      </PageChromeContext.Provider>
    </StandaloneNavActions>
  );
}
