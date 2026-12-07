export function DashboardMainContentShell({ children }) {
    return (
        <div className="min-h-0 flex-1 overflow-y-auto pb-10 no-scrollbar pr-1 md:pr-2">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">{children}</div>
        </div>
    );
}
