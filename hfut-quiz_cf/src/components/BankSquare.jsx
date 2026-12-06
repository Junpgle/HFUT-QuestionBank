import {BankContribution} from './BankContribution.jsx';
import {PrivateBankManager} from './PrivateBankManager.jsx';
import {useLayoutEffect, useMemo, useState} from 'react';
import {BookOpen, Brain, Check, Plus, Search, LibraryBig} from 'lucide-react';
import {filterBanks, getBankTags, isMyBank} from '../utils/myBanks.js';
import {getBankUpdateLabel, sortBanksByUpdatedAt} from '../utils/bankUpdates.js';
import {AppShell} from './layout/AppShell';
import {NavBar} from './layout/NavBar.jsx';
import {PageHeader} from './layout/PageHeader.jsx';
import {Segmented} from './ui/Segmented.jsx';
import {Button} from './ui/Button.jsx';

const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : [];
const bankUpdateTimes = typeof __QBANK_BANK_UPDATE_TIMES__ !== 'undefined' ? __QBANK_BANK_UPDATE_TIMES__ : {};
const tagClass = active => 'qb-press inline-flex min-h-8 items-center rounded-full border px-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 '+(active
    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-300');

// 公开分享的三步说明，放在公开投稿卡片下方。
const SHARE_STEPS = [
    ['选择题库', '使用本地自定义题库，或上传 Qbank JSON。'],
    ['检查并完善信息', '核对题目、来源、分享许可和公开署名。'],
    ['审核通过后公开', '提交后进入审核流程，采纳后所有用户都能使用。'],
];

export function BankSquare({subjects, choices, isGuest, onChange, onBack, onRequireLogin, onUnlockPrivateBank, customSubjects, currentUser, initialContribution, extensionContribution=false}) {
    // 仅在进入广场时重置页面滚动，不干扰筛选或添加题库后的浏览位置。
    useLayoutEffect(() => {
        document.getElementById('root')?.scrollTo({top: 0, left: 0, behavior: 'instant'});
    }, []);
    const [category,setCategory] = useState('全部');
    const [tag,setTag] = useState('全部');
    const [query,setQuery] = useState('');
    const privateSubjects=subjects.filter(subject=>subject.privateBank);
    const publicSubjects=subjects.filter(subject=>!subject.privateBank);
    const categories=useMemo(()=>['全部',...new Set(publicSubjects.map(subject=>subject.category||'其他'))],[publicSubjects]);
    const tags=useMemo(()=>['全部',...new Set(publicSubjects.flatMap(subject=>getBankTags(subject,aiFiles)))],[publicSubjects]);
    const results=sortBanksByUpdatedAt(filterBanks(publicSubjects,{category,tag,query},aiFiles),bankUpdateTimes);
    const addedCount=isGuest?0:publicSubjects.filter(subject=>isMyBank(subject,choices)).length;
    return (
        <AppShell nav={<NavBar back={{label: '返回首页', onClick: onBack}} />}>
            <main style={{viewTransitionName: 'card-bank-square'}} className="flex-1 pb-10">
                <PageHeader
                    icon={LibraryBig}
                    title="题库广场"
                    subtitle="发现更多课程，添加到首页"
                    actions={isGuest && <Button variant="tinted" onClick={onRequireLogin}>登录后添加内置题库</Button>}
                />
                <div className="app-container space-y-4 pt-4">
                    {/* 公开投稿与私有题库：桌面并排，手机上下排列。两个直接子元素的位置被 e2e 用例依赖。 */}
                    <section aria-label="题库分享与管理" className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                        <div className="flex min-w-0 flex-col rounded-card border border-slate-200/90 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                            <BankContribution key={extensionContribution?'extension':initialContribution||'new'} customSubjects={customSubjects} initialSubject={initialContribution} fromExtension={extensionContribution} officialSubjects={publicSubjects} user={currentUser} onRequireLogin={onRequireLogin}/>
                            <div className="mt-4 flex-1 rounded-xl bg-slate-900/[.04] p-4 dark:bg-white/[.05]">
                                <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-100">公开分享流程</p>
                                <ol className="mt-3 space-y-3">
                                    {SHARE_STEPS.map(([title, desc], i) => (
                                        <li key={title} className="flex items-start gap-3">
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{String(i + 1).padStart(2, '0')}</span>
                                            <div>
                                                <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">{title}</p>
                                                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                        <PrivateBankManager subjects={privateSubjects} customSubjects={customSubjects} choices={choices} isGuest={isGuest} onRequireLogin={onRequireLogin} onChange={onChange} onUnlockPrivateBank={onUnlockPrivateBank}/>
                    </section>

                    <div className="flex flex-col gap-3">
                        <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-card focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900">
                            <Search size={18} aria-hidden="true" className="shrink-0 text-slate-400"/>
                            <input aria-label="搜索题库" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索题库名称、分类或标签" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:text-sm"/>
                        </label>
                        <Segmented scrollable label="课程分类" value={category} onChange={setCategory} options={categories.map(c => ({value: c, label: c}))}/>
                        <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2">
                            <span className="mr-1 shrink-0 text-[13px] font-medium text-slate-600 dark:text-slate-400">标签</span>
                            {tags.map(t => (
                                <button key={t} type="button" aria-pressed={tag===t} onClick={()=>setTag(t)} className={tagClass(tag===t)}>{t}</button>
                            ))}
                        </div>
                        <p className="text-right text-[13px] tabular-nums text-slate-600 dark:text-slate-400" aria-live="polite">共 {results.length} 个 · 已添加 {addedCount} 个</p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                        {results.map(subject=>{
                            const added=!isGuest && isMyBank(subject,choices);
                            const updateBadge=getBankUpdateLabel(subject.bankUpdatedAt);
                            const Icon=subject.id==='innovation'?Brain:BookOpen;
                            return <article key={subject.id} className="flex flex-col rounded-card border border-slate-200/90 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900">
                                <div className="mb-3 flex items-start justify-between gap-2">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={24} aria-hidden="true"/></div>
                                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                                        {updateBadge&&<span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">{updateBadge}</span>}
                                        <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">{subject.totalCount>0?subject.totalCount+' 题':subject.category}</span>
                                    </div>
                                </div>
                                <h2 className="text-[17px] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.name}</h2>
                                <p className="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-400">{subject.description || subject.category || '内置题库'}</p>
                                {subject.contributor&&<p className="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-400">贡献者：{subject.contributor}</p>}
                                <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
                                    {getBankTags(subject,aiFiles).map(t=><span key={t} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t}</span>)}
                                </div>
                                <Button variant={added ? 'secondary' : 'tinted'} className="mt-auto w-full" onClick={()=>onChange(subject.id,!added)} aria-label={(added?'移出首页：':'添加到首页：')+subject.name}>
                                    {added ? <Check size={16} aria-hidden="true"/> : <Plus size={16} aria-hidden="true"/>}
                                    {added?'已添加 · 移出':'添加到首页'}
                                </Button>
                            </article>;
                        })}
                    </div>
                    {!results.length && <p className="py-14 text-center text-sm text-slate-600 dark:text-slate-400">没有符合条件的题库</p>}
                </div>
            </main>
        </AppShell>
    );
}
