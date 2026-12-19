import { createContext, useContext } from 'react';

// 通过根布局统一管理反馈弹窗，导航菜单、页脚和「关于 Qbank」页面共用同一个入口。
export const FeedbackContext = createContext(() => {});

export function useFeedback() {
  return useContext(FeedbackContext);
}
