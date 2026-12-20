import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavActionsProvider } from './NavActionsContext.jsx';
import { forceAppReload } from '../../utils/appUpdate.js';
import { useSharedModalTransition } from '../../utils/studyMotion.js';
import { createModalLoader, useModalModule } from '../usePreloadedLazy.js';
import { LazyModalLoading } from '../LazyModalLoading.jsx';
import { api } from '../../api.js';

const apiSettingsModal = createModalLoader(() => import('../../ApiSettingsModal.jsx'));

/**
 * 非首页路由（报表、关于、介绍、注册、账号等）的导航入口：与首页保持一致。
 * 题库相关的数据管理只在首页可用，这里不显示。
 */
export function StandaloneNavActions({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => api.getCurrentUser());
  const [showApiSettings, setShowApiSettings] = useState(false);
  const apiModalTransition = useSharedModalTransition();
  const [apiSettingsModule, setApiSettingsModule, apiSettingsLoader] = useModalModule(showApiSettings, apiSettingsModal, {
    silentError: true,
    waitForTransition: apiModalTransition.waitForTransition,
  });
  const ApiSettingsModal = apiSettingsModule?.default;
  useEffect(() => {
    const sync = () => setUser(api.getCurrentUser());
    window.addEventListener('storage', sync);
    window.addEventListener('app_user_changed', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('app_user_changed', sync);
    };
  }, []);
  const value = useMemo(() => ({
    refresh: () => forceAppReload({reuseAssets:true}),
    openApiSettings: element => apiModalTransition.open(
      element,
      () => setShowApiSettings(true),
      { preload: apiSettingsModal, setModule: setApiSettingsModule, immediate: true },
    ),
    account: {
      user,
      login: () => navigate('/?login=1'),
      logout: () => { if (!window.confirm('确定要退出当前账号登录吗？')) return; api.logout(); setUser(null); navigate('/'); },
    },
  }), [user, navigate, apiModalTransition, setApiSettingsModule]);
  const closeApiSettings = () => apiModalTransition.close(() => setShowApiSettings(false));
  return (
    <NavActionsProvider value={value}>
      {children}
      {showApiSettings && (ApiSettingsModal ? (
        <div className="contents" data-qbank-swap-instant={apiSettingsLoader.fromLoading ? 'true' : undefined}>
          <ApiSettingsModal show onClose={closeApiSettings} />
        </div>
      ) : (
        <LazyModalLoading
          title="API 设置"
          size="lg"
          error={apiSettingsLoader.error}
          onRetry={apiSettingsLoader.retry}
          onClose={closeApiSettings}
        />
      ))}
    </NavActionsProvider>
  );
}
