export function DashboardPage({
    header,
    searchPanel,
    resetModal,
    children,
}) {
    // 全局导航栏在外层；欢迎信息与桌面搜索位于滚动区上方，主体内容独立滚动。
    return (
        <div className="dashboard-viewport flex h-full min-h-0 w-full max-w-[80rem] mx-auto flex-col overflow-hidden transition-colors duration-300">
            {header}
            {searchPanel}
            {resetModal}
            {children}
        </div>
    );
}
