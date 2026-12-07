import {BankContribution} from './BankContribution.jsx';
import {PrivateBankManager} from './PrivateBankManager.jsx';
import {PrivateBankTrial} from './PrivateBankTrial.jsx';
import {api} from '../api.js';
import {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {BookOpen, Brain, ChevronLeft, Check, Plus, Search, LibraryBig, Star} from 'lucide-react';
import {getBankTags, isMyBank} from '../utils/myBanks.js';
import {filterByFacets, toggleInSet} from '../utils/bankFacets.js';
import {getBankUpdateLabel, sortBanksByUpdatedAt} from '../utils/bankUpdates.js';

const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : [];
const bankUpdateTimes = typeof __QBANK_BANK_UPDATE_TIMES__ !== 'undefined' ? __QBANK_BANK_UPDATE_TIMES__ : {};
export function BankSquare({subjects, choices, isGuest, onChange, onBack, onRequireLogin, onUnlockPrivateBank, customSubjects, currentUser, initialContribution, extensionContribution=false,onTrialProgress,onTrialResume,favoriteIds=[],onToggleFavorite}) {
    // 仅在进入广场时重置页面滚动，不干扰筛选或添加题库后的浏览位置。
    useLayoutEffect(() => {
        document.getElementById('root')?.scrollTo({top: 0, left: 0, behavior: 'instant'});
    }, []);
    // 搜索、分类和标签放在同一个状态对象中；重置时一次性清空，避免多选条件残留。
    const [filters,setFilters] = useState({query:'',categories:[],tags:[]});
    const {query,categories,tags} = filters;
    const [catalog,setCatalog]=useState([]);
    const [catalogRevision,setCatalogRevision]=useState(0);
    const [catalogError,setCatalogError]=useState('');
    const [trialBank,setTrialBank]=useState(null);
    useEffect(()=>{
        let active=true;
        api.getPrivateBankCatalog().then(r=>{if(active){setCatalog(r?.banks||[]);setCatalogError('');}}).catch(()=>{if(active){setCatalog([]);setCatalogError('公开私有题库暂不可用');}});
        return ()=>{active=false;};
    },[catalogRevision]);
    const privateSubjects=subjects.filter(subject=>subject.privateBank);
    const publicSubjects=subjects.filter(subject=>!subject.privateBank);
    const squareSubjects=[...publicSubjects,...catalog.map(s=>({...s,totalCount:s.questionCount,tags:['私有题库',...(s.trialEnabled?['免费试用']:[])]}))];
    const categoryOptions=useMemo(()=>[...new Set(squareSubjects.map(subject=>subject.category||'其他'))],[squareSubjects]);
    const tagOptions=useMemo(()=>[...new Set(squareSubjects.flatMap(subject=>getBankTags(subject,aiFiles)))],[squareSubjects]);
    const filteredSubjects=useMemo(
        ()=>filterByFacets(squareSubjects,{categories,tags,query,aiFiles}),
        [squareSubjects,categories,tags,query]
    );
    // 更新时间仍是默认顺序；收藏题库置顶，且按最近收藏顺序排列。
    const results=useMemo(()=>{
        const updated=sortBanksByUpdatedAt(filteredSubjects,bankUpdateTimes);
        return [...updated].sort((a,b)=>{
            const indexA=favoriteIds.indexOf(a.id);
            const indexB=favoriteIds.indexOf(b.id);
            if(indexA<0&&indexB<0)return 0;
            if(indexA<0)return 1;
            if(indexB<0)return -1;
            return indexB-indexA;
        });
    },[filteredSubjects,favoriteIds]);
    const filtersActive=Boolean(query.trim())||categories.length>0||tags.length>0;
    const resetFilters=()=>setFilters({query:'',categories:[],tags:[]});
    const addedCount=isGuest?0:publicSubjects.filter(subject=>isMyBank(subject,choices)).length;
    return (
        <main style={{viewTransitionName: 'card-bank-square'}} className="min-h-screen w-full overflow-x-hidden bg-transparent px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-6xl xl:max-w-7xl">
                <button type="button" onClick={onBack} className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-blue-600 border border-slate-200 hover:border-blue-200 rounded-xl text-sm font-bold shadow-sm dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
                    <ChevronLeft size={18}/> 返回首页
                </button>
                <header className="text-center flex flex-col items-center mb-6 mt-2">
                    <div className="mb-3 flex h-12 w-12 rotate-3 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 dark:shadow-indigo-900/20 md:h-16 md:w-16"><LibraryBig className="h-6 w-6 md:h-8 md:w-8"/></div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-3xl">题库广场</h1>
                    <p className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">发现更多课程，添加到首页</p>
                    {isGuest && <button type="button" onClick={onRequireLogin} className="mt-2 text-sm font-bold text-blue-600 dark:text-blue-400">登录后添加内置题库</button>}
                </header>
                <section aria-label="题库分享与管理" className="mb-6 grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                    <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                        <BankContribution key={extensionContribution?'extension':initialContribution||'new'} customSubjects={customSubjects} initialSubject={initialContribution} fromExtension={extensionContribution} officialSubjects={publicSubjects} user={currentUser} onRequireLogin={onRequireLogin}/>
                        <div className="mt-4 flex-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">公开分享流程</p>
                            <div className="mt-3 space-y-3">
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">01</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">选择题库</p><p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">使用本地自定义题库，或上传 Qbank JSON。</p></div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">02</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">检查并完善信息</p><p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">核对题目、来源、分享许可和公开署名。</p></div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">03</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">审核通过后公开</p><p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">提交后进入审核流程，采纳后所有用户都能使用。</p></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <PrivateBankManager subjects={privateSubjects} customSubjects={customSubjects} choices={choices} isGuest={isGuest} onRequireLogin={onRequireLogin} onChange={onChange} onUnlockPrivateBank={onUnlockPrivateBank} onListingChanged={()=>setCatalogRevision(v=>v+1)}/>
                </section>
                <div className="mb-6 space-y-3">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <Search size={18} className="shrink-0 text-slate-400"/>
                        <input aria-label="搜索题库" value={query}
                            onChange={event=>setFilters(current=>({...current,query:event.target.value}))}
                            placeholder="搜索题库名称、分类或标签"
                            className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none dark:text-slate-100"/>
                    </div>
                    <div role="group" aria-label="课程分类筛选" className="flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/70 p-1.5 shadow-sm no-scrollbar dark:border-slate-800 dark:bg-slate-900/60">
                        <button type="button" aria-pressed={categories.length===0}
                            onClick={()=>setFilters(current=>({...current,categories:[]}))}
                            className={'shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:text-sm '+(categories.length===0?'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm':'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800')}>全部</button>
                        {categoryOptions.map(category=>(
                            <button key={category} type="button" aria-pressed={categories.includes(category)}
                                onClick={()=>setFilters(current=>({...current,categories:toggleInSet(current.categories,category)}))}
                                className={'shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition-all sm:text-sm '+(categories.includes(category)?'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm':'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800')}>{category}</button>
                        ))}
                    </div>
                    <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2 px-1">
                        <span className="mr-1 shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">标签</span>
                        <button type="button" aria-pressed={tags.length===0}
                            onClick={()=>setFilters(current=>({...current,tags:[]}))}
                            className={'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors '+(tags.length===0?'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-400':'border-slate-200 bg-white/70 text-slate-500 hover:border-blue-200 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400')}>全部</button>
                        {tagOptions.map(tagOption=>(
                            <button key={tagOption} type="button" aria-pressed={tags.includes(tagOption)}
                                onClick={()=>setFilters(current=>({...current,tags:toggleInSet(current.tags,tagOption)}))}
                                className={'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors '+(tags.includes(tagOption)?'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-400':'border-slate-200 bg-white/70 text-slate-500 hover:border-blue-200 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400')}>{tagOption}</button>
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                            <Star size={14} aria-hidden="true" className="text-amber-500"/>
                            {favoriteIds.length ? ('已收藏 ' + favoriteIds.length + ' 个，收藏的排在最前') : '点卡片上的收藏按钮，常看的题库会排在最前'}
                        </span>
                        <span aria-live="polite" className="tabular-nums">
                            共 {results.length} 个 · 已添加 {addedCount} 个
                            {filtersActive&&<button type="button" onClick={resetFilters} className="ml-2 min-h-8 rounded-lg px-2 font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800">重置筛选</button>}
                        </span>
                    </div>
                </div>
                {catalogError&&<p className="mb-3 text-xs text-slate-500">{catalogError} <button type="button" className="underline" onClick={()=>setCatalogRevision(v=>v+1)}>重试</button></p>}
                {trialBank&&<PrivateBankTrial key={trialBank.bankId} bank={trialBank} currentUser={currentUser} onRequireLogin={onRequireLogin} onClose={()=>setTrialBank(null)} onUnlock={(raw,resume)=>{onUnlockPrivateBank?.(raw);onChange(raw.id,true);setTrialBank(null);onBack?.();onTrialResume?.(raw,resume);}} onTrialProgress={onTrialProgress}/>}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 xl:grid-cols-5">
                    {results.map(subject=>{
                        const authorized=subject.privateBank&&privateSubjects.some(s=>s.id===subject.id);
                        const added=!isGuest&&isMyBank(subject,choices);
                        const updateBadge=getBankUpdateLabel(subject.bankUpdatedAt);
                        const Icon=subject.id==='innovation'?Brain:BookOpen;
                        const favorited=favoriteIds.includes(subject.id);
                        const questionCount=Number(subject.totalCount??subject.questionCount??0)||0;
                        const description=subject.description||subject.category||'内置题库';
                        const descriptionText=questionCount>0&&!String(description).includes(String(questionCount))
                            ? description+' · '+questionCount+' 道题'
                            : description;
                        return <article key={subject.id} className={'flex min-w-0 flex-col rounded-2xl border bg-white p-3.5 text-left shadow-sm sm:p-4 dark:bg-slate-900 '+(favorited?'border-amber-200/80 dark:border-amber-900/50':'border-slate-200/90 dark:border-slate-800')}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={20}/></div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                    {updateBadge&&<span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">{updateBadge}</span>}
                                    <button type="button" onClick={()=>onToggleFavorite?.(subject.id)} aria-pressed={favorited}
                                        aria-label={(favorited?'取消收藏：':'收藏：')+subject.name} title={favorited?'取消收藏':'收藏'}
                                        className={'qb-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 '+(favorited?'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40':'text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-amber-400')}>
                                        <Star size={18} aria-hidden="true" className={favorited?'fill-amber-400':undefined}/>
                                    </button>
                                </div>
                            </div>
                            <h2 className="mt-2.5 break-words text-[15px] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName||subject.name}</h2>
                            <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-slate-600 dark:text-slate-400">
                                {descriptionText}
                            </p>
                            {subject.contributor&&<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">贡献者：{subject.contributor}</p>}
                            <div className="mb-3 mt-2 flex flex-wrap gap-1.5">
                                {getBankTags(subject,aiFiles).map(tag=><span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{tag}</span>)}
                            </div>
                            {subject.privateBank&&!authorized
                                ? <div className="mt-auto space-y-2">
                                    <p className="text-xs text-slate-500">{subject.creatorLabel?'创建者：'+subject.creatorLabel:'邀请制题库'} · {subject.trialEnabled?'固定 '+subject.trialCount+' 题试用':'需邀请码'}</p>
                                    <button type="button" onClick={()=>setTrialBank(subject)} className="w-full rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-bold text-white">{subject.trialEnabled?'免费试用 / 解锁':'查看解锁方式'}</button>
                                </div>
                                : <button type="button" onClick={()=>onChange(subject.id,!added)} aria-label={(added?'移出首页：':'添加到首页：')+subject.name}
                                    className={'mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all sm:text-sm '+(added?'border-slate-200 text-slate-500 hover:text-red-600 dark:border-slate-700 dark:text-slate-400':'border-blue-100 bg-blue-50 text-blue-700 hover:border-blue-300 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400')}>
                                    {added?<Check size={16}/>:<Plus size={16}/>} {added?'已添加 · 移出':'添加到首页'}
                                </button>}
                        </article>;
                    })}
                </div>
                {!results.length && <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                    <p>没有符合条件的题库</p>
                    {filtersActive&&<button type="button" onClick={resetFilters} className="min-h-9 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">重置筛选</button>}
                </div>}
            </div>
        </main>
    );
}
