import { useAnimeStaggerEntrance } from '../utils/animeMotion.js';

export function DashboardMainContentShell({ children }) {
    const gridRef = useAnimeStaggerEntrance([], {
        selector: ':scope > *',
        y: 18,
        scale: 0.97,
        duration: 340,
        staggerMs: 50,
        maxItems: 10,
        once: true,
    });
    return (
        <div className="pb-10">
            <div ref={gridRef} className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">{children}</div>
        </div>
    );
}
