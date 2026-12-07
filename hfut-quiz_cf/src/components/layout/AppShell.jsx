/** 普通页面内容容器；公共导航、页脚和回到顶部由根 AppLayout 管理。 */
export function AppShell({ children }) {
  return <div className="qbank-scroll-fade flex w-full flex-1 flex-col">{children}</div>;
}
