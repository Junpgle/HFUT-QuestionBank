import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavActionsProvider } from './NavActionsContext.jsx';
import { forceAppReload } from '../../utils/appUpdate.js';
import { api } from '../../api.js';

const ApiSettingsModal = lazy(() => import('../../ApiSettingsModal.jsx'));

/**
 * 非首页路由（报表、关于、介绍、注册、账号等）的导航入口：与首页保持一致。
 * 题库相关的数据管理只在首页可用，这里不显示。
 */
export function StandaloneNavActions({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => api.getCurrentUser());
  const [showApiSettings, setShowApiSettings] = useState(false);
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
    openApiSettings: () => setShowApiSettings(true),
    account: {
      user,
      login: () => navigate('/?login=1'),
      logout: () => { if (!window.confirm('确定要退出当前账号登录吗？')) return; api.logout(); setUser(null); navigate('/'); },
    },
  }), [user, navigate]);
  return (
    <NavActionsProvider value={value}>
      {children}
      {showApiSettings && (
        <Suspense fallback={null}>
          <ApiSettingsModal show onClose={() => setShowApiSettings(false)} />
        </Suspense>
      )}
    </NavActionsProvider>
  );
}
