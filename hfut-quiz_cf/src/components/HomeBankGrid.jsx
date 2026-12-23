import { useMemo, useState } from 'react';
import { BookOpen, Brain, LibraryBig, Star } from 'lucide-react';
import { getBankTags } from '../utils/myBanks.js';
import { filterByFacets, toggleInSet } from '../utils/bankFacets.js';
import { SPRING_POP, triggerCelebrateBurst, triggerMicroPop, useAnimeStaggerEntrance } from '../utils/animeMotion.js';


const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : []; // eslint-disable-line no-undef -- 构建时注入
const tagClass = active => 'qb-press inline-flex min-h-8 items-center rounded-full border px-3 text-[0.8125rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (active
    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-300');
// 卡片右上角的收藏星标：已收藏时点亮，点击切换。
const starButton = active => 'qb-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (active
    ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40'
    : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-amber-400');

/**
 * 内置题库列表：直接铺开在首页题库广场卡片之后，一排两张。
 * 收藏的题库排在最前；收藏只保存在本机，不影响学习记录。
 * 标题默认不渲染，由调用方和工具栏放在同一行。
 */
export function HomeBankGrid({ catalog, favoriteIds, onToggleFavorite, onOpen, query = '', onQueryChange, showTitle = false, title = '内置题库' }) {
    // 分类与标签都是筛选条件，可以多选；选多个时同时满足（交集）才显示。
    const [categories, setCategories] = useState([]);
    const [tags, setTags] = useState([]);
    const setQuery = onQueryChange || (() => {});
    const categoryOptions = useMemo(() => [...new Set(catalog.map(subject => subject.category || '其他'))], [catalog]);
    const tagOptions = useMemo(() => [...new Set(catalog.flatMap(subject => getBankTags(subject, aiFiles)))], [catalog]);
    const filtered = useMemo(() => filterByFacets(catalog, { categories, tags, query, aiFiles }), [catalog, categories, tags, query]);
    const visible = useMemo(() => {
        const favorite = id => favoriteIds.includes(id);
        return [...filtered].sort((a, b) => {
            if (favorite(a.id) !== favorite(b.id)) return favorite(a.id) ? -1 : 1;
            // 收藏的按收藏先后，后收藏的在前。
            return favorite(a.id) ? favoriteIds.indexOf(b.id) - favoriteIds.indexOf(a.id) : 0;
        });
    }, [filtered, favoriteIds]);
    const filtersActive = Boolean(query.trim()) || categories.length > 0 || tags.length > 0;
    const resetFilters = () => { setQuery(''); setCategories([]); setTags([]); };
    const filterKey = `${categories.join(',')}|${tags.join(',')}|${query.trim()}`;
    const gridRef = useAnimeStaggerEntrance([filterKey], { selector: ':scope > article', y: 18, scale: 0.96, staggerMs: 32, maxItems: 18, skipInitial: true });

    return (
        <section aria-labelledby={showTitle ? 'home-square-title' : undefined} data-testid="home-square-panel" className="space-y-4">
            {showTitle && <h2 id="home-square-title" className="text-lg font-semibold text-slate-950 dark:text-slate-50">{title}</h2>}
            <div className="flex flex-col gap-3">
                <div role="group" aria-label="课程分类筛选" className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 shrink-0 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400">分类</span>
                    <button type="button" aria-pressed={categories.length === 0} onClick={() => setCategories([])} className={tagClass(categories.length === 0)}>全部</button>
                    {categoryOptions.map(c => (
                        <button key={c} type="button" aria-pressed={categories.includes(c)} onClick={() => setCategories(current => toggleInSet(current, c))} className={tagClass(categories.includes(c))}>{c}</button>
                    ))}
                </div>
                <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 shrink-0 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400">标签</span>
                    <button type="button" aria-pressed={tags.length === 0} onClick={() => setTags([])} className={tagClass(tags.length === 0)}>全部</button>
                    {tagOptions.map(t => (
                        <button key={t} type="button" aria-label={t} aria-pressed={tags.includes(t)} onClick={() => setTags(current => toggleInSet(current, t))} className={tagClass(tags.includes(t))}>{t}</button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5"><Star size={14} aria-hidden="true" className="text-amber-500"/>{favoriteIds.length ? `已收藏 ${favoriteIds.length} 个，收藏的排在最前` : '点卡片上的收藏按钮，常看的题库会排在最前'}</span>
                    <span aria-live="polite" className="tabular-nums">共 {visible.length} 个{filtersActive && <button type="button" onClick={resetFilters} className="ml-2 min-h-8 rounded-lg px-2 font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800">重置筛选</button>}</span>
                </div>
            </div>

            {visible.length ? (
                <div ref={gridRef} className="qbank-reveal-stagger qbank-reveal grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 xl:grid-cols-5">
                    {visible.map(subject => {
                        const favorited = favoriteIds.includes(subject.id);
                        const Icon = subject.id === 'innovation' ? Brain : BookOpen;
                        return (
                            <article key={subject.id} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined}
                                onClick={onOpen ? () => onOpen(subject) : undefined}
                                onKeyDown={onOpen ? event => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onOpen(subject); } } : undefined}
                                className={'qbank-card-lift flex min-w-0 flex-col rounded-card border bg-white p-3.5 text-left shadow-card sm:p-4 dark:bg-slate-900 ' + (onOpen ? 'cursor-pointer hover:border-blue-300 dark:hover:border-blue-900/70 ' : '') + (favorited ? 'border-amber-200/80 dark:border-amber-900/50' : 'border-slate-200/90 dark:border-slate-800')}>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={20} aria-hidden="true"/></div>
                                    <button type="button" onClick={event => {
                                        event.stopPropagation();
                                        const btn = event.currentTarget;
                                        triggerMicroPop(btn.querySelector('svg'), { scale: [0.68, 1], rotate: [-18, 0], ease: SPRING_POP() });
                                        if (!favorited) triggerCelebrateBurst(btn, { count: 6, radius: 24, colors: ['#f59e0b', '#fbbf24', '#fde047'] });
                                        onToggleFavorite(subject.id);
                                    }} aria-pressed={favorited} aria-label={(favorited ? '取消收藏：' : '收藏：') + subject.name} title={favorited ? '取消收藏' : '收藏'} className={starButton(favorited)}>
                                        <Star size={18} aria-hidden="true" className={favorited ? 'fill-amber-400' : undefined}/>
                                    </button>
                                </div>
                                <h3 className="mt-2.5 break-words text-[0.9375rem] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName || subject.name}</h3>
                                <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-5 text-slate-600 dark:text-slate-400">{subject.description || subject.category || '内置题库'}</p>
                                <div className="mb-3 mt-2 flex flex-wrap gap-1.5">
                                    {getBankTags(subject, aiFiles).map(t => <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t}</span>)}
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-slate-600 dark:text-slate-400">
                    <LibraryBig size={28} aria-hidden="true" className="text-slate-400"/>
                    <p>没有符合条件的题库</p>
                    <button type="button" onClick={resetFilters} className="min-h-9 rounded-xl border border-slate-200 px-3 text-[0.8125rem] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">重置筛选</button>
                </div>
            )}
        </section>
    );
}
