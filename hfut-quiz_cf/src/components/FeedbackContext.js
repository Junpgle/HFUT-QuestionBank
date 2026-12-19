import { createContext, useContext, useEffect } from 'react';

// 通过根布局统一管理反馈弹窗，导航菜单、页脚和「关于 Qbank」页面共用同一个入口。
export const FeedbackContext = createContext(() => {});

export function useFeedback() {
  return useContext(FeedbackContext);
}

let activeStudyFeedbackPath = '';

export function getActiveStudyFeedbackPath() {
  return activeStudyFeedbackPath;
}

export function useSyncFeedbackPagePath(active, path) {
  useEffect(() => {
    if (!active) {
      activeStudyFeedbackPath = '';
      return undefined;
    }
    activeStudyFeedbackPath = typeof path === 'string' ? path : '';
    return () => {
      activeStudyFeedbackPath = '';
    };
  }, [active, path]);
}
