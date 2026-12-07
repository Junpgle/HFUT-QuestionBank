import { createContext, useContext } from 'react';

/**
 * 导航栏右侧标准入口的数据与回调，由 App 统一提供，保证每个页面看到的导航栏一样。
 * refresh / openApiSettings / dataMenu / account 均为可选，缺失时不渲染对应按钮。
 */
const NavActionsContext = createContext(null);

export const NavActionsProvider = NavActionsContext.Provider;

export function useNavActions() {
  return useContext(NavActionsContext);
}
