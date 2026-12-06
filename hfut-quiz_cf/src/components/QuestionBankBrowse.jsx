import { useMemo, useState } from 'react';
import { BookOpen, Brain, LibraryBig, Search, Star } from 'lucide-react';
import { filterBanks, getBankTags } from '../utils/myBanks.js';
import { getBankUpdateLabel } from '../utils/bankUpdates.js';
import { Segmented } from './ui/Segmented.jsx';

const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : []; // eslint-disable-line no-undef -- 构建时注入
const tagClass = active => 'qb-press inline-flex min-h-8 items-center rounded-full border px-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (active
    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-300');
const favoriteButton = active => 'qb-press inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (active
    ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60'
    : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-amber-700/70 dark:hover:text-amber-300');

/**
 * 内置题库列表：直接铺开在首页题库广场卡片之后，一排两张。
 * 收藏的题库排在最前；收藏只保存在本机，不影响学习记录。
 */
export function QuestionBankBrowse({ catalog, favoriteIds, onToggleFavorite }) {
    const [category, setCategory] = useState('全部');
    const [tag, setTag] = useState('全部');
    const [query, setQuery] = useState('');
    const categories = useMemo(() => ['全部', ...new Set(catalog.map(subject => subject.category || '其他'))], [catalog]);
    const tags = useMemo(() => ['全部', ...new Set(catalog.flatMap(subject => getBankTags(subject, aiFiles)))], [catalog]);
    const filtered = useMemo(() => filterBanks(catalog, { category, tag, query }, aiFiles), [catalog, category, tag, query]);
    const visible = useMemo(() => {
        const favorite = id => favoriteIds.includes(id);
        return [...filtered].sort((a, b) => {
            if (favorite(a.id) !== favorite(b.id)) return favorite(a.id) ? -1 : 1;
            // 收藏的按收藏先后，后收藏的在前。
            return favorite(a.id) ? favoriteIds.indexOf(b.id) - favoriteIds.indexOf(a.id) : 0;
        });
    }, [filtered, favoriteIds]);
    const filtersActive = Boolean(query.trim()) || category !== '全部' || tag !== '全部';
    const resetFilters = () => { setQuery(''); setCategory('全部'); setTag('全部'); };

    return (
        <section aria-labelledby="home-square-title" data-testid="home-square-panel" className="space-y-4">
            <h2 id="home-square-title" className="text-lg font-semibold text-slate-950 dark:text-slate-50">全部内置题库</h2>
            <div className="flex flex-col gap-3">
                <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950">
                    <Search size={18} aria-hidden="true" className="shrink-0 text-slate-400"/>
                    <input aria-label="搜索题库" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索题库名称、分类或标签" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:text-sm"/>
                </label>
                <Segmented scrollable label="课程分类" value={category} onChange={setCategory} options={categories.map(c => ({ value: c, label: c }))}/>
                <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 shrink-0 text-[13px] font-medium text-slate-600 dark:text-slate-400">标签</span>
                    {tags.map(t => (
                        <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={tagClass(tag === t)}>{t}</button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5"><Star size={14} aria-hidden="true" className="text-amber-500"/>{favoriteIds.length ? `已收藏 ${favoriteIds.length} 个，收藏的排在最前` : '点卡片上的收藏按钮，常看的题库会排在最前'}</span>
                    <span aria-live="polite" className="tabular-nums">共 {visible.length} 个{filtersActive && <button type="button" onClick={resetFilters} className="ml-2 min-h-8 rounded-lg px-2 font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800">重置筛选</button>}</span>
                </div>
            </div>

            {visible.length ? (
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                    {visible.map(subject => {
                        const favorited = favoriteIds.includes(subject.id);
                        const Icon = subject.id === 'innovation' ? Brain : BookOpen;
                        const updateBadge = getBankUpdateLabel(subject.bankUpdatedAt);
                        return (
                            <article key={subject.id} className={'flex min-w-0 flex-col rounded-card border bg-white p-3.5 shadow-card sm:p-4 dark:bg-slate-900 ' + (favorited ? 'border-amber-200/80 dark:border-amber-900/50' : 'border-slate-200/90 dark:border-slate-800')}>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={20} aria-hidden="true"/></div>
                                    <div className="flex shrink-0 flex-col items-end gap-1">
                                        {updateBadge && <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">{updateBadge}</span>}
                                        <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">{subject.totalCount > 0 ? subject.totalCount + ' 题' : subject.category}</span>
                                    </div>
                                </div>
                                <h3 className="mt-2.5 break-words text-[15px] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName || subject.name}</h3>
                                <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-600 dark:text-slate-400">{subject.description || subject.category || '内置题库'}</p>
                                <div className="mb-3 mt-2 flex flex-wrap gap-1.5">
                                    {getBankTags(subject, aiFiles).map(t => <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t}</span>)}
                                </div>
                                <button type="button" onClick={() => onToggleFavorite(subject.id)} aria-pressed={favorited} aria-label={(favorited ? '取消收藏：' : '收藏：') + subject.name} className={favoriteButton(favorited) + ' mt-auto self-start'}>
                                    <Star size={15} aria-hidden="true" className={favorited ? 'fill-amber-400 text-amber-500' : undefined}/>
                                    {favorited ? '已收藏' : '收藏'}
                                </button>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-slate-600 dark:text-slate-400">
                    <LibraryBig size={28} aria-hidden="true" className="text-slate-400"/>
                    <p>没有符合条件的题库</p>
                    <button type="button" onClick={resetFilters} className="min-h-9 rounded-xl border border-slate-200 px-3 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">重置筛选</button>
                </div>
            )}
        </section>
    );
}
