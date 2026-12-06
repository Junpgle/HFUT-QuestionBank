import {FullscreenButton} from './components/FullscreenButton';
import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { isPreview, resolveApiBase } from './config/apiEnvironment.js';
import './index.css';
import {installPointerGuard} from './utils/pointerGuard.js';
import { RouteLoading, RouteError } from './components/RouteFallbacks';
import {ConsentGate} from './components/ConsentGate.jsx';
import {REFRESH_PARAM} from './utils/appUpdate.js';
import {applyTheme, getThemeMode, THEME_MODES} from './utils/theme.js';
import {StandaloneNavActions} from './components/layout/StandaloneNavActions.jsx';

// 在路由加载前同步系统栏颜色，避免 PWA 启动时闪现蓝色或错误主题。
try { applyTheme(getThemeMode()); } catch { applyTheme(THEME_MODES.SYSTEM); }
installPointerGuard();

// 只用于本次完整网络导航，启动后移除参数，避免污染分享链接与历史记录。
const startupUrl = new URL(window.location.href);
// Recovery uses a separate asset graph on the same origin, without installing a worker.
const safeMode = /\/safe(?:\.html)?\/?$/.test(startupUrl.pathname);
if (startupUrl.searchParams.has(REFRESH_PARAM)) {
  startupUrl.searchParams.delete(REFRESH_PARAM);
  window.history.replaceState(window.history.state, '', startupUrl.href);
}

// 进站分流：打开网站时若停在根路径，未登录的用户先落到「首页」（介绍页），已登录的停留在「题库」。
// 只在启动时执行一次；之后从导航点「题库」不会被弹回。带查询参数的深链不受影响。
try {
  const atRoot = startupUrl.hash === '' || startupUrl.hash === '#' || startupUrl.hash === '#/' || startupUrl.hash.startsWith('#/?');
  const hasQuery = (startupUrl.hash.split('?')[1] || '').length > 0;
  const loggedIn = Boolean(localStorage.getItem('auth_token'));
  if (atRoot && !hasQuery && !loggedIn) window.history.replaceState(window.history.state, '', startupUrl.href.replace(/#\/?$/, '#/introduce'));
} catch { /* 存储不可用时按已登录处理 */ }

// Discard interaction caches left by older versions; never delete personal study progress.
try {
  localStorage.removeItem('app_thread_cache_v1');
  sessionStorage.removeItem('app_report_bundle_cache_v1');
  if('caches' in window)caches.delete('api-cache').catch(()=>{});
} catch {}

const preview = isPreview(import.meta.env.VITE_QBANK_PREVIEW, window.location.hostname);
if (!preview && !safeMode) registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    });
  },
});

const App = lazy(() => import('./App.jsx'));
const Report = lazy(() => import('./Report.jsx'));
const Introduce = lazy(() => import('./Introduce.jsx'));
const AboutPage = lazy(() => import('./AboutPage.jsx'));
const Register = lazy(() => import('./Register.jsx'));
const PasswordReset = lazy(() => import('./PasswordReset.jsx'));
const PrivacyPage = lazy(() => import('./PrivacyPage.jsx'));
const AccountPrivacy = lazy(() => import('./AccountPrivacy.jsx'));

// 进站分流：直接访问根路径时，未登录落在「首页」（介绍页），已登录落在「题库」。
// 只在裸根路径生效，带查询参数的深链（如 view=bank-square）不受影响。
const withSuspense = (element) => (
  <Suspense fallback={<RouteLoading />}>{element}</Suspense>
);

// 顶部导航的三个页面在空闲时预加载：切换时不必再等 chunk，也就不会闪出全屏加载页。
const prefetchRouteChunks = () => {
  const load = () => {
    Promise.allSettled([
      import('./Introduce.jsx'),
      import('./Report.jsx'),
      import('./AboutPage.jsx'),
    ]);
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 2500 });
  else window.setTimeout(load, 1200);
};

const router = createHashRouter([
  { path: '/', element: withSuspense(<ConsentGate><App /></ConsentGate>), errorElement: <RouteError /> },
  { path: '/report', element: withSuspense(<StandaloneNavActions><ConsentGate><Report /></ConsentGate></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/introduce', element: withSuspense(<StandaloneNavActions><Introduce /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/about', element: withSuspense(<StandaloneNavActions><AboutPage /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/register', element: withSuspense(<StandaloneNavActions><Register /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/reset-password', element: withSuspense(<StandaloneNavActions><PasswordReset /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/privacy', element: withSuspense(<StandaloneNavActions><PrivacyPage /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/terms', element: withSuspense(<StandaloneNavActions><PrivacyPage terms /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '/account', element: withSuspense(<StandaloneNavActions><AccountPrivacy /></StandaloneNavActions>), errorElement: <RouteError /> },
  { path: '*', element: <RouteError /> },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {preview && <div role="status" style={{position:'relative',zIndex:10000,textAlign:'center',background:'#fef3c7',color:'#78350f',padding:'6px',fontSize:'13px'}}>PR 测试预览 · {resolveApiBase(true, import.meta.env.VITE_QBANK_PREVIEW_API_BASE) === 'https://worker.junpgle.me/api' ? '连接正式后端，操作可能实际写入云端；建议使用测试账号' : '独立测试 API 或配置无效'}</div>}
    {safeMode && <div role="status" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs text-center p-2">安全启动模式 · 学习数据保留 · 暂不启用离线缓存 <a className="underline" href="./#/">返回普通模式</a></div>}
    <RouterProvider router={router} />
    <FullscreenButton fallback />
  </React.StrictMode>
);

prefetchRouteChunks();
