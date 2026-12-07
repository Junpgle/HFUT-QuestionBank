export function DashboardPage({
    header,
    searchPanel,
    resetModal,
    children,
}) {
    // 导航栏在外层；这里只负责内容区：固定高度，内容区内部滚动。
    return (
        <div className="dashboard-viewport flex h-full min-h-0 w-full max-w-[80rem] mx-auto flex-col overflow-hidden transition-colors duration-300">
            {header}
            {searchPanel}
            {resetModal}
            {children}
        </div>
    );
}
