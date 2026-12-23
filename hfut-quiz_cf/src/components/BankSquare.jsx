import {BankContribution} from './BankContribution.jsx';
import {PrivateBankManager} from './PrivateBankManager.jsx';
import {PrivateBankTrial} from './PrivateBankTrial.jsx';
import {api} from '../api.js';
import {useEffect, useMemo, useRef, useState} from 'react';
import { AppShell } from './layout/AppShell.jsx';
import { PageNav } from './layout/AppLayout.jsx';
import {BookOpen,Brain,Check,Plus,Search,LibraryBig} from 'lucide-react';
import {useSharedModalTransition} from '../utils/studyMotion.js';
import {getBankTags, isMyBank} from '../utils/myBanks.js';
import {filterByFacets, toggleInSet} from '../utils/bankFacets.js';
import {getBankUpdateLabel, sortBanksByUpdatedAt} from '../utils/bankUpdates.js';
import {useScrollReveal} from './layout/useScrollReveal.js';
import {SPRING_POP,triggerCelebrateBurst,triggerMicroPop,useAnimeStaggerEntrance} from '../utils/animeMotion.js';

const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : [];
const bankUpdateTimes = typeof __QBANK_BANK_UPDATE_TIMES__ !== 'undefined' ? __QBANK_BANK_UPDATE_TIMES__ : {};
// 习概考前限时置顶：北京时间 12 月 23 日全天有效，12 月 24 日 00:00 自动失效。
const temporaryPinnedBanks = [
    { id: 'hgdmy-xigai', order: 0, expiresAt: Date.parse('2026-12-24T00:00:00+08:00') },
    { id: 'private-dafd949c69664a0dbeb4ef50f6413f0b', order: 1, expiresAt: Date.parse('2026-12-24T00:00:00+08:00') },
];
const tagClass = active => 'qb-press inline-flex min-h-8 items-center rounded-full border px-3 text-[0.8125rem] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 ' + (active
    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-300');
export function BankSquare({active=true, navActions, navLeadActions, children, subjects, choices, isGuest, onChange, onRequireLogin, onUnlockPrivateBank, customSubjects, currentUser, initialContribution, extensionContribution=false,onTrialProgress,onTrialResume,onTrialStart}) {
    // 独立题库广场不经过 AppShell，因此需要在本页启动卡片滚动浮出观察器。
    // 题库列表高度较大，顶部接近视口时就触发，避免等整张长列表露出后才显示第一行。
    useScrollReveal({ selector: '.qbank-bank-card-reveal', threshold: 0.01, rootMargin: '0px 0px 80px 0px', enabled: active });
    // 搜索、分类和标签放在同一个状态对象中；重置时一次性清空，避免多选条件残留。
    const [filters,setFilters] = useState({query:'',categories:[],tags:[]});
    const {query,categories,tags} = filters;
    const [catalog,setCatalog]=useState([]);
    const [catalogRevision,setCatalogRevision]=useState(0);
    const [catalogError,setCatalogError]=useState('');
    const [trialBank,setTrialBank]=useState(null);
    const trialModalTransition=useSharedModalTransition({dialog:true,panelSelector:'[data-qbank-trial-dialog]'});
    const [pinNow,setPinNow]=useState(()=>Date.now());
    useEffect(()=>{
        const nextExpiry=Math.min(...temporaryPinnedBanks.map(pin=>pin.expiresAt));
        const timer=window.setTimeout(()=>setPinNow(Date.now()),Math.max(0,nextExpiry-Date.now()+50));
        return ()=>window.clearTimeout(timer);
    },[]);
    const catalogCache = useRef({revision:-1, checkedAt:0});
    useEffect(()=>{
        if(!active) { setTrialBank(null); return; }
        if(catalogCache.current.revision===catalogRevision && Date.now()-catalogCache.current.checkedAt<5*60_000)return;
        let live=true;
        api.getPrivateBankCatalog({force:catalogRevision>0}).then(r=>{
            if(live){catalogCache.current={revision:catalogRevision,checkedAt:Date.now()};setCatalog(r?.banks||[]);setCatalogError('');}
        }).catch(()=>{if(live)setCatalogError('公开私有题库暂不可用');});
        return ()=>{live=false;};
    },[active,catalogRevision]);
    // 离开广场时只保留筛选状态与目录，不再为后台页面构造卡片。
    const listing=useMemo(()=>{
        if(!active)return null;
        const privateSubjects=subjects.filter(s=>s.privateBank);
        const publicSubjects=subjects.filter(s=>!s.privateBank);
        const banks=[...publicSubjects,...catalog.map(s=>({...s,totalCount:s.questionCount,tags:['私有题库',...(s.trialEnabled?['免费试用']:[])]}))];
        const categoryOptions=[...new Set(banks.map(s=>s.category||'其他'))];
        const tagOptions=[...new Set(banks.flatMap(s=>getBankTags(s,aiFiles)))];
        const authorizedIds=new Set(privateSubjects.map(s=>s.id));
        // 先按更新时间排序，输入搜索词时只筛选，保持同一更新时间下的原始顺序。
        const pinnedOrder=new Map(temporaryPinnedBanks
            .filter(pin=>pin.expiresAt>pinNow)
            .map(pin=>[pin.id,pin.order]));
        const sorted=sortBanksByUpdatedAt(banks,bankUpdateTimes).sort((a,b)=>{
            const rankA=pinnedOrder.get(a.id),rankB=pinnedOrder.get(b.id);
            if(rankA===undefined&&rankB===undefined)return 0;
            if(rankA===undefined)return 1;
            if(rankB===undefined)return -1;
            return rankA-rankB;
        });
        return {privateSubjects,publicSubjects,categoryOptions,tagOptions,authorizedIds,pinnedOrder,sorted};
    },[active,subjects,catalog,pinNow]);
    const results=useMemo(
        ()=>listing?filterByFacets(listing.sorted,{categories,tags,query,aiFiles}):[],
        [listing,categories,tags,query]
    );
    const filterKey=`${categories.join(',')}|${tags.join(',')}|${query.trim()}`;
    const resultsGridRef=useAnimeStaggerEntrance([filterKey,active],{selector:':scope > article',y:14,scale:0.98,duration:240,staggerMs:24,maxItems:12,ease:'outQuart',enabled:active,skipInitial:true});
    if(!listing)return null;
    const {privateSubjects,publicSubjects,categoryOptions,tagOptions,authorizedIds,pinnedOrder}=listing;
    const filtersActive=Boolean(query.trim())||categories.length>0||tags.length>0;
    const resetFilters=()=>setFilters({query:'',categories:[],tags:[]});
    const addedCount=isGuest?0:publicSubjects.filter(subject=>isMyBank(subject,choices)).length;
    return (
        <AppShell>
        <PageNav navActions={navActions} leadActions={navLeadActions} />
        <main data-qbank-page-vt style={{viewTransitionName: 'card-bank-square'}} className="flex-1 w-full overflow-x-hidden bg-transparent px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-6xl xl:max-w-7xl">
                <header className="text-center flex flex-col items-center mb-6 mt-2">
                    <div className="mb-3 flex h-12 w-12 rotate-3 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 dark:shadow-indigo-900/20 md:h-16 md:w-16"><LibraryBig className="h-6 w-6 md:h-8 md:w-8"/></div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100 sm:text-3xl">题库广场</h1>
                    {isGuest && <button type="button" onClick={onRequireLogin} className="mt-2 text-sm font-bold text-blue-600 dark:text-blue-400">登录后添加内置题库</button>}
                </header>
                <section aria-label="题库分享与管理" className="mb-6 grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
                    <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                        <BankContribution key={extensionContribution?'extension':initialContribution||'new'} customSubjects={customSubjects} initialSubject={initialContribution} fromExtension={extensionContribution} officialSubjects={publicSubjects} user={currentUser} onRequireLogin={onRequireLogin}/>
                        <div className="mt-4 flex-1 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">公开分享流程</p>
                            <div className="mt-3 space-y-3">
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[0.6875rem] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">01</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">选择题库</p><p className="mt-0.5 text-[0.6875rem] leading-relaxed text-slate-500 dark:text-slate-400">使用本地自定义题库，或上传 Qbank JSON。</p></div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[0.6875rem] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">02</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">检查并完善信息</p><p className="mt-0.5 text-[0.6875rem] leading-relaxed text-slate-500 dark:text-slate-400">核对题目、来源、分享许可和公开署名。</p></div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[0.6875rem] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">03</span>
                                    <div><p className="text-xs font-semibold text-slate-700 dark:text-slate-200">审核通过后公开</p><p className="mt-0.5 text-[0.6875rem] leading-relaxed text-slate-500 dark:text-slate-400">提交后进入审核流程，采纳后所有用户都能使用。</p></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <PrivateBankManager subjects={privateSubjects} customSubjects={customSubjects} choices={choices} isGuest={isGuest} onRequireLogin={onRequireLogin} onChange={onChange} onUnlockPrivateBank={onUnlockPrivateBank} onListingChanged={()=>setCatalogRevision(v=>v+1)}/>
                </section>
                <section aria-label="题库搜索与筛选" className="mb-6 space-y-4">
                    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                        <h2 className="shrink-0 text-lg font-semibold text-slate-950 dark:text-slate-50">全部题库</h2>
                        <label className="ml-2 flex h-10 min-w-[10rem] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-card focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 sm:max-w-sm dark:border-slate-700 dark:bg-slate-900">
                            <Search size={16} aria-hidden="true" className="shrink-0 text-slate-400"/>
                            <input aria-label="搜索题库" value={query}
                                onChange={event=>setFilters(current=>({...current,query:event.target.value}))}
                                placeholder="搜索题库名称、分类或标签"
                                className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"/>
                        </label>
                    </div>
                    <div className="flex flex-col gap-3">
                        <div role="group" aria-label="课程分类筛选" className="flex flex-wrap items-center gap-2">
                            <span className="mr-1 shrink-0 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400">分类</span>
                            <button type="button" aria-pressed={categories.length===0}
                                onClick={()=>setFilters(current=>({...current,categories:[]}))}
                                className={tagClass(categories.length===0)}>全部</button>
                            {categoryOptions.map(category=>(
                                <button key={category} type="button" aria-pressed={categories.includes(category)}
                                    onClick={()=>setFilters(current=>({...current,categories:toggleInSet(current.categories,category)}))}
                                    className={tagClass(categories.includes(category))}>{category}</button>
                            ))}
                        </div>
                        <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2">
                            <span className="mr-1 shrink-0 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400">标签</span>
                            <button type="button" aria-pressed={tags.length===0}
                                onClick={()=>setFilters(current=>({...current,tags:[]}))}
                                className={tagClass(tags.length===0)}>全部</button>
                            {tagOptions.map(tagOption=>(
                                <button key={tagOption} type="button" aria-label={tagOption} aria-pressed={tags.includes(tagOption)}
                                    onClick={()=>setFilters(current=>({...current,tags:toggleInSet(current.tags,tagOption)}))}
                                    className={tagClass(tags.includes(tagOption))}>{tagOption}</button>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2 text-[0.8125rem] text-slate-600 dark:text-slate-400">
                            <span aria-live="polite" className="tabular-nums">
                                共 {results.length} 个 · 已添加 {addedCount} 个
                                {filtersActive&&<button type="button" onClick={resetFilters} className="ml-2 min-h-8 rounded-lg px-2 font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800">重置筛选</button>}
                            </span>
                        </div>
                    </div>
                </section>
                {catalogError&&<p className="mb-3 text-xs text-slate-500">{catalogError} <button type="button" className="underline" onClick={()=>setCatalogRevision(v=>v+1)}>重试</button></p>}
                {trialBank&&<PrivateBankTrial key={trialBank.bankId} bank={trialBank} currentUser={currentUser} onRequireLogin={onRequireLogin} onClose={()=>trialModalTransition.close(()=>setTrialBank(null))} onStartTrial={trial=>{setTrialBank(null);onTrialStart?.(trial);}} onUnlock={(raw,resume)=>{onUnlockPrivateBank?.(raw);onChange(raw.id || 'private-'+raw.bankId,true);setTrialBank(null);onTrialResume?.(raw,resume);}} onTrialProgress={onTrialProgress}/>}
                <div ref={resultsGridRef} className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 xl:grid-cols-5">
                    {results.map(subject=>{
                        const authorized=subject.privateBank&&authorizedIds.has(subject.id);
                        const pinned=pinnedOrder.has(subject.id);
                        const added=!isGuest&&isMyBank(subject,choices);
                        const updateBadge=getBankUpdateLabel(subject.bankUpdatedAt);
                        const Icon=subject.id==='innovation'?Brain:BookOpen;
                        const questionCount=Number(subject.totalCount??subject.questionCount??0)||0;
                        const description=subject.description||subject.category||'内置题库';
                        const descriptionText=questionCount>0&&!String(description).includes(String(questionCount))
                            ? description+' · '+questionCount+' 道题'
                            : description;
                        return <article key={subject.id} className="qbank-bank-card-reveal qbank-card-lift flex min-w-0 flex-col rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-sm hover:border-blue-200 hover:shadow-md sm:p-4 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900/60">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Icon size={20}/></div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                    {pinned&&<span title="置顶至 2026 年 12 月 23 日" className="rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[0.625rem] font-bold text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">限时置顶</span>}
                                    {updateBadge&&<span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-1 text-[0.625rem] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">{updateBadge}</span>}
                                </div>
                            </div>
                            <h2 className="mt-2.5 break-words text-[0.9375rem] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName||subject.name}</h2>
                            <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-5 text-slate-600 dark:text-slate-400">
                                {descriptionText}
                            </p>
                            {subject.contributor&&<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">贡献者：{subject.contributor}</p>}
                            <div className="mb-3 mt-2 flex flex-wrap gap-1.5">
                                {getBankTags(subject,aiFiles).map(tag=><span key={tag} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{tag}</span>)}
                            </div>
                            {subject.privateBank&&!authorized
                                ? <div className="mt-auto space-y-2">
                                    <p className="text-xs text-slate-500">{subject.creatorLabel?'创建者：'+subject.creatorLabel:'邀请制题库'} · {subject.trialEnabled?'固定 '+subject.trialCount+' 题试用':'需邀请码'}</p>
                                    <button type="button" onClick={event=>trialModalTransition.open(event.currentTarget,()=>setTrialBank(subject))} className="w-full rounded-xl bg-indigo-600 px-3 py-2.5 text-sm font-bold text-white">{subject.trialEnabled?'免费试用 / 解锁':'查看解锁方式'}</button>
                                </div>
                                : <button type="button" onClick={event=>{
                                        const btn=event.currentTarget;
                                        triggerMicroPop(btn.querySelector('svg'),{scale:[0.72,1],ease:SPRING_POP()});
                                        if(!added)triggerCelebrateBurst(btn,{count:6,radius:26});
                                        onChange(subject.id,!added);
                                    }} aria-label={(added?'移出首页：':'添加到首页：')+subject.name}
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
        {children}
        </AppShell>
    );
}
