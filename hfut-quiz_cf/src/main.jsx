import {FullscreenButton} from './components/FullscreenButton';
import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import localforage from 'localforage';
import { startupIntroductionDestination } from './utils/studyNavigation.js';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { isPreview, resolveApiBase } from './config/apiEnvironment.js';
import './index.css';
import {installPointerGuard} from './utils/pointerGuard.js';
import { RouteLoading, RouteError } from './components/RouteFallbacks';
import { retryDynamicImport } from './utils/chunkRecovery.js';
import { trackResourceLoad } from './utils/resourceLoadProgress.js';
import {REFRESH_PARAM} from './utils/appUpdate.js';
import {
  activateWaitingOrInstallingWorker,
  clearPendingSwUpgrade,
  hasPendingSwUpgrade,
  markPendingSwUpgrade,
  shouldReloadAfterPendingUpgrade,
} from './utils/swActivation.js';
import {applyTheme, getThemeMode, THEME_MODES} from './utils/theme.js';
import {applyFontScalePercent, DEFAULT_FONT_SCALE_PERCENT, getFontScalePercent} from './utils/fontScale.js';
import {AppLayout} from './components/layout/AppLayout.jsx';
import {PwaInstallGuide} from './components/PwaInstallGuide.jsx';
import {initializePwaInstall} from './utils/pwaInstall.js';
import {StudyHomeRoute} from './components/StudyRoutes.jsx';

// 在路由加载前同步系统栏颜色与字体缩放，避免 PWA 启动时闪现错误主题或字号跳变。
try { applyTheme(getThemeMode()); } catch { applyTheme(THEME_MODES.SYSTEM); }
try { applyFontScalePercent(getFontScalePercent()); } catch { applyFontScalePercent(DEFAULT_FONT_SCALE_PERCENT); }
installPointerGuard();

// 只用于本次完整网络导航，启动后移除参数，避免污染分享链接与历史记录。
const startupUrl = new URL(window.location.href);
// Recovery uses a separate asset graph on the same origin, without installing a worker.
const safeMode = /\/safe(?:\.html)?\/?$/.test(startupUrl.pathname);
const upgrading=startupUrl.searchParams.has(REFRESH_PARAM);
if (upgrading) {
  if (!safeMode) markPendingSwUpgrade(localStorage);
  startupUrl.searchParams.delete(REFRESH_PARAM);
  window.history.replaceState(window.history.state, '', startupUrl.href);
}

// 仅在冷启动根路径分流新游客；站内导航回首页不会再次触发。

// Discard interaction caches left by older versions; never delete personal study progress.
try {
  localStorage.removeItem('app_thread_cache_v1');
  sessionStorage.removeItem('app_report_bundle_cache_v1');
  if('caches' in window)caches.delete('api-cache').catch(()=>{});
} catch { /* 忽略清理旧版本缓存时的存储异常 */ }

const preview = isPreview(import.meta.env.VITE_QBANK_PREVIEW, window.location.hostname);
const pendingUpgrade = !preview && !safeMode && (upgrading || hasPendingSwUpgrade(localStorage));
initializePwaInstall(!preview && !safeMode);
// 首个路由代码到达后再安装离线资源，避免大文件预缓存与首页争抢带宽。
async function registerOfflineCache() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // 原生注册不绑定默认 controllerchange 刷新，其他标签页升级也不打断答题。
  const registration = await navigator.serviceWorker.register('./sw.js', {
    updateViaCache: 'none',
  }).catch(() => null);
  if (!registration) return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {});
  });

  const hadPendingUpgrade = !upgrading && hasPendingSwUpgrade(localStorage);
  const bypassWaiting = !navigator.serviceWorker.controller && Boolean(registration.waiting);
  const shouldActivateNow = upgrading || hadPendingUpgrade || bypassWaiting;
  if (!shouldActivateNow) return;

  if (hadPendingUpgrade && navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        clearPendingSwUpgrade(localStorage);
        if (shouldReloadAfterPendingUpgrade({ storage: sessionStorage })) {
          window.location.reload();
        }
      },
      { once: true },
    );
  }

  // 仅授权本次手动刷新或未完成的升级任务激活新 worker，不能在后续后台检查时沿用。
  await activateWaitingOrInstallingWorker(registration, {
    onActivated: () => clearPendingSwUpgrade(localStorage),
    onNoUpdate: () => clearPendingSwUpgrade(localStorage),
  });
}

let registrationScheduled = false;
if (pendingUpgrade) {
  registrationScheduled = true;
  registerOfflineCache();
}
function routePage(load) {
  return lazy(async () => {
    const page = await retryDynamicImport(load);
    if (!preview && !safeMode && !registrationScheduled) {
      registrationScheduled = true;
      window.setTimeout(registerOfflineCache, 1000);
    }
    return page;
  });
}

const loadHome = trackResourceLoad('study', () => import('./App.jsx'));
const App = routePage(loadHome);
const Report = routePage(trackResourceLoad('report', () => import('./Report.jsx')));
const Introduce = routePage(trackResourceLoad('introduce', () => import('./Introduce.jsx')));
const AboutPage = routePage(trackResourceLoad('about', () => import('./AboutPage.jsx')));
const Register = routePage(trackResourceLoad('register', () => import('./Register.jsx')));
const PasswordReset = routePage(trackResourceLoad('reset-password', () => import('./PasswordReset.jsx')));
const PrivacyPage = routePage(trackResourceLoad('privacy', () => import('./PrivacyPage.jsx')));
const AccountPrivacy = routePage(trackResourceLoad('account', () => import('./AccountPrivacy.jsx')));

// 页面按需加载，根布局保持挂载。
const withSuspense = (element, loadingProps) => (
  <Suspense fallback={<RouteLoading {...loadingProps} />}>{element}</Suspense>
);

async function startApp() {
  // 本地数据库不可用或超时则留在首页，避免阻塞启动或误判已有记录。
  try {
    const currentUrl = new URL(window.location.href);
    // 只预载已登录用户正在打开的首页或广场，与账号授权核实并行。
    if (localStorage.getItem('auth_token') && /^(?:#\/(?:square)?(?:\?.*)?|#?)$/.test(currentUrl.hash)) {
      loadHome().catch(() => {});
    }
    if (!safeMode && !currentUrl.search && ['', '#', '#/'].includes(currentUrl.hash) && !localStorage.getItem('auth_token')) {
      let timer;
      const destination = await Promise.race([
        startupIntroductionDestination({
          hash: currentUrl.hash,
          search: currentUrl.search,
          safeMode,
          storage: localStorage,
          progressStore: localforage,
          smartStore: localforage.createInstance({ name: 'qbank-smart-learning', storeName: 'learning_v1' }),
        }),
        new Promise(resolve => { timer = setTimeout(() => resolve(null), 1500); }),
      ]).finally(() => clearTimeout(timer));
      if (destination && window.location.href === currentUrl.href && !localStorage.getItem('auth_token')) {
        currentUrl.hash = destination;
        window.history.replaceState(window.history.state, '', currentUrl.href);
      }
    }
  } catch { /* 访问本地存储失败时保留原路径 */ }

  const router = createHashRouter([
  {
    element: <AppLayout StudyComponent={App} ReportComponent={Report} />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <StudyHomeRoute /> },
      { path: 'square', element: <></> },
      { path: 'report', element: <></> },
      { path: 'introduce', element: withSuspense(<Introduce />, { loadKey: 'introduce', resource: '产品介绍' }), errorElement: <RouteError /> },
      { path: 'about', element: withSuspense(<AboutPage />, { loadKey: 'about', resource: '关于与更新日志' }), errorElement: <RouteError /> },
      { path: 'register', element: withSuspense(<Register />, { loadKey: 'register', resource: '注册页面' }), errorElement: <RouteError /> },
      { path: 'reset-password', element: withSuspense(<PasswordReset />, { loadKey: 'reset-password', resource: '找回密码页面' }), errorElement: <RouteError /> },
      { path: 'privacy', element: withSuspense(<PrivacyPage />, { loadKey: 'privacy', resource: '隐私政策' }), errorElement: <RouteError /> },
      { path: 'terms', element: withSuspense(<PrivacyPage terms />, { loadKey: 'privacy', resource: '服务条款' }), errorElement: <RouteError /> },
      { path: 'account', element: withSuspense(<AccountPrivacy />, { loadKey: 'account', resource: '账号与隐私设置' }), errorElement: <RouteError /> },
      { path: '*', element: <RouteError /> },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {preview && <div role="status" style={{position:'relative',zIndex:10000,textAlign:'center',background:'#fef3c7',color:'#78350f',padding:'6px',fontSize:'13px'}}>PR 测试预览 · {resolveApiBase(true, import.meta.env.VITE_QBANK_PREVIEW_API_BASE) === 'https://worker.junpgle.me/api' ? '连接正式后端，操作可能实际写入云端；建议使用测试账号' : '独立测试 API 或配置无效'}</div>}
    {safeMode && <div role="status" className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs text-center p-2">安全启动模式 · 学习数据保留 · 暂不启用离线缓存 <a className="underline" href="./#/">返回普通模式</a></div>}
    <RouterProvider router={router} />
    <FullscreenButton fallback />
    {!preview && !safeMode && <PwaInstallGuide />}
  </React.StrictMode>
);


}

startApp().catch(error => {
  console.error('Qbank 启动失败', error);
  const notice = document.getElementById('qbank-boot-slow');
  if (notice) notice.hidden = false;
});
