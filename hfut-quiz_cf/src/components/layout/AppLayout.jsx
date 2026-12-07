import { createContext, useContext, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NavBar, HomeNavButtons } from './NavBar.jsx';
import { NavActionsProvider, useNavActions } from './NavActionsContext.jsx';
import { StandaloneNavActions } from './StandaloneNavActions.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import { BackToTop } from './BackToTop.jsx';
import { useScrollReveal } from './useScrollReveal.js';

// 页面只声明自己的导航配置；只有根布局创建真正的导航栏。
function createPageChromeStore() {
  let snapshot = null;
  const listeners = new Set();
  const notify = () => listeners.forEach(listener => listener());
  return {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getSnapshot: () => snapshot,
    publish(owner, routeKey, props) { snapshot = { owner, routeKey, props }; notify(); },
    clear(owner) { if (snapshot?.owner === owner) { snapshot = null; notify(); } },
  };
}
const PageChromeContext = createContext(null);
const EMPTY_CHROME = {};
function usePageChrome() {
  const store = useContext(PageChromeContext);
  const { key } = useLocation();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return snapshot?.routeKey === key ? snapshot.props : EMPTY_CHROME;
}

// 首页小按钮组是同一套导航配置的内联投影，不创建第二个悬浮导航。
export function PageNav({ floatingAfterAnchor = false, navActions, ...props }) {
  const store = useContext(PageChromeContext);
  const { key } = useLocation();
  const owner = useRef(Symbol('page-chrome'));
  const anchorRef = useRef(null);
  const defaults = useNavActions();
  useLayoutEffect(() => {
    store.publish(owner.current, key, { ...props, navActions, anchorRef: floatingAfterAnchor ? anchorRef : null });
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
function GlobalFooter() {
  const { layoutMode, hidden, footerAccount = true } = usePageChrome();
  const { pathname } = useLocation();
  if (layoutMode === 'full' || hidden) return null;
  return <><SiteFooter account={footerAccount} /><BackToTop key={pathname} /></>;
}
export function AppLayout() {
  const [store] = useState(createPageChromeStore);
  useScrollReveal();
  return (
    <StandaloneNavActions>
      <PageChromeContext.Provider value={store}>
        <div className="qbank-global-layout flex min-h-screen w-full flex-col">
          <GlobalNavigation />
          <Outlet />
          <GlobalFooter />
        </div>
      </PageChromeContext.Provider>
    </StandaloneNavActions>
  );
}
