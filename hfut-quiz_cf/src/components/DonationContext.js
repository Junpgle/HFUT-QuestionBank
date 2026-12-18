import { createContext, useContext } from 'react';

// 通过根布局统一管理弹窗，页脚和「关于 Qbank」页面共用同一个入口。
export const DonationContext = createContext(() => {});

export function useDonation() {
  return useContext(DonationContext);
}
