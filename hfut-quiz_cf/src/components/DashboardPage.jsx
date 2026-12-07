export function DashboardPage({
    header,
    searchPanel,
    resetModal,
    children,
}) {
    // 全局导航栏在外层；欢迎信息、桌面搜索与主体内容随 #root 统一滚动，可滚入悬浮顶栏背后。
    return (
        <div className="dashboard-viewport flex w-full max-w-[80rem] mx-auto flex-col transition-colors duration-300">
            {header}
            {searchPanel}
            {resetModal}
            {children}
        </div>
    );
}
