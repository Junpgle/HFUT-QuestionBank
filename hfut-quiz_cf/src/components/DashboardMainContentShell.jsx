export function DashboardMainContentShell({ children }) {
    return (
        <div className="pb-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">{children}</div>
        </div>
    );
}
