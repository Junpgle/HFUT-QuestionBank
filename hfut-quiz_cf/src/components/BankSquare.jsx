import {BankContribution} from './BankContribution.jsx';
import {api} from '../api.js';
import {useLayoutEffect, useMemo, useState} from 'react';
import {BookOpen, Brain, ChevronLeft, Check, Plus, Search, LibraryBig, LockKeyhole, KeyRound, Loader2} from 'lucide-react';
import {filterBanks, getBankTags, isMyBank} from '../utils/myBanks.js';
import {getBankUpdateLabel, sortBanksByUpdatedAt} from '../utils/bankUpdates.js';

const aiFiles = typeof __QBANK_AI_EXPLANATION_FILES__ !== 'undefined' ? __QBANK_AI_EXPLANATION_FILES__ : [];
const bankUpdateTimes = typeof __QBANK_BANK_UPDATE_TIMES__ !== 'undefined' ? __QBANK_BANK_UPDATE_TIMES__ : {};
export function BankSquare({subjects, choices, isGuest, onChange, onBack, onRequireLogin, onUnlockPrivateBank, customSubjects, currentUser, initialContribution, extensionContribution=false}) {
    // 仅在进入广场时重置页面滚动，不干扰筛选或添加题库后的浏览位置。
    useLayoutEffect(() => {
        document.getElementById('root')?.scrollTo({top: 0, left: 0, behavior: 'instant'});
    }, []);
    const [category,setCategory] = useState('全部');
    const [tag,setTag] = useState('全部');
    const [query,setQuery] = useState('');
    const [inviteCode,setInviteCode] = useState('');
    const [redeeming,setRedeeming] = useState(false);
    const [redeemError,setRedeemError] = useState('');
    const [redeemMessage,setRedeemMessage] = useState('');
    const privateSubjects=subjects.filter(s=>s.privateBank);
    const publicSubjects=subjects.filter(s=>!s.privateBank);
    const categories = useMemo(() => ['全部', ...new Set(publicSubjects.map(s => s.category || '其他'))], [publicSubjects]);
    const tags = useMemo(() => ['全部', ...new Set(publicSubjects.flatMap(s => getBankTags(s, aiFiles)))], [publicSubjects]);
    const results = sortBanksByUpdatedAt(filterBanks(publicSubjects, {category, tag, query}, aiFiles), bankUpdateTimes);
    const addedCount = isGuest ? 0 : subjects.filter(s => isMyBank(s,choices)).length;
    const redeemInvite=async event=>{
        event.preventDefault();
        if(isGuest){onRequireLogin();return;}
        if(redeeming||!inviteCode.trim())return;
        setRedeeming(true);setRedeemError('');setRedeemMessage('');
        try{
            const result=await api.redeemPrivateBank(inviteCode.trim());
            if(!result?.bank)throw new Error('服务器没有返回已解锁的题库信息');
            onUnlockPrivateBank?.(result.bank);
            setInviteCode('');
            setRedeemMessage(result.alreadyUnlocked?'这个题库已经解锁过了，可以直接添加到首页。':'解锁成功，私有题库已加入下方列表。');
        }catch(error){
            setRedeemError(error.message||'邀请码兑换失败，请检查后重试。');
        }finally{
            setRedeeming(false);
        }
    };
    return (
        <main style={{viewTransitionName: 'card-bank-square'}} className="min-h-screen w-full overflow-x-hidden py-10 px-4 sm:px-6 lg:px-8 bg-transparent">
            <div className="mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-6xl xl:max-w-7xl">
                <button type="button" onClick={onBack} className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-600 hover:text-blue-600 border border-slate-200 hover:border-blue-200 rounded-xl text-sm font-bold shadow-sm dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
                    <ChevronLeft size={18}/> 返回首页
                </button>
                <header className="text-center flex flex-col items-center mb-8 mt-3">
                    <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 w-14 h-14 md:w-20 md:h-20 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-500/30 text-white rotate-3 dark:shadow-indigo-900/20"><LibraryBig className="w-7 h-7 md:w-10 md:h-10"/></div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight dark:text-slate-100">题库广场</h1>
                    <p className="text-slate-500 mt-2 font-semibold text-xs sm:text-sm dark:text-slate-400">发现更多课程，添加到首页</p>
                    {isGuest && <button type="button" onClick={onRequireLogin} className="mt-3 text-sm font-bold text-blue-600 dark:text-blue-400">登录后添加内置题库</button>}
                </header>
                <div className="mb-6"><BankContribution key={extensionContribution?'extension':initialContribution||'new'} customSubjects={customSubjects} initialSubject={initialContribution} fromExtension={extensionContribution} officialSubjects={publicSubjects} user={currentUser} onRequireLogin={onRequireLogin}/></div>
                <section className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:p-5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                    <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300"><LockKeyhole size={20}/></div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">私有题库</h2>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">输入管理员提供的邀请码解锁。题目不会出现在公开题库列表中，权限绑定当前账号。</p>
                        </div>
                    </div>
                    <form onSubmit={redeemInvite} className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <div className="relative min-w-0 flex-1">
                            <KeyRound size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                            <input value={inviteCode} onChange={event=>setInviteCode(event.target.value)} disabled={isGuest||redeeming} maxLength={80} autoComplete="off" spellCheck={false} aria-label="私有题库邀请码" placeholder={isGuest?'登录后输入邀请码':'请输入邀请码，例如 QB-…'} className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-indigo-950"/>
                        </div>
                        <button type="submit" disabled={redeeming||(!isGuest&&!inviteCode.trim())} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400">
                            {redeeming?<Loader2 size={16} className="animate-spin"/>:<LockKeyhole size={16}/>}
                            {isGuest?'登录后解锁':redeeming?'正在验证…':'解锁题库'}
                        </button>
                    </form>
                    {redeemError&&<p role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">{redeemError}</p>}
                    {redeemMessage&&<p role="status" className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">{redeemMessage}</p>}
                    <div className="mt-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">已解锁的私有题库</h3>
                            <span className="text-xs text-slate-400">{privateSubjects.length} 个</span>
                        </div>
                        {privateSubjects.length>0?<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {privateSubjects.map(subject=>{
                                const added=!isGuest&&isMyBank(subject,choices);
                                return <article key={subject.id} className="flex min-w-0 flex-col rounded-xl border border-indigo-100 bg-white p-4 dark:border-indigo-900/50 dark:bg-slate-900">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <span className="text-xl" aria-hidden="true">{subject.icon||'🔒'}</span>
                                            <h4 className="min-w-0 break-words text-sm font-bold text-slate-800 dark:text-slate-100">{subject.name}</h4>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">{subject.questionCount} 题</span>
                                    </div>
                                    <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{subject.description||subject.category}</p>
                                    <button type="button" onClick={()=>onChange(subject.id,!added)} className={'mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition '+(added?'border-slate-200 text-slate-500 hover:border-red-200 hover:text-red-600 dark:border-slate-700 dark:text-slate-400':'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300')}>
                                        {added?<Check size={14}/>:<Plus size={14}/>}
                                        {added?'已添加 · 移出首页':'添加到首页'}
                                    </button>
                                </article>;
                            })}
                        </div>:<p className="rounded-xl border border-dashed border-indigo-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-indigo-900/50">尚未解锁私有题库。获得邀请码后即可在这里添加。</p>}
                    </div>
                </section>
                <div className="mb-6 space-y-3">
                    <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                        <Search size={18} className="text-slate-400 shrink-0"/>
                        <input aria-label="搜索题库" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索题库名称、分类或标签" className="w-full min-w-0 bg-transparent outline-none text-sm text-slate-800 dark:text-slate-100"/>
                    </div>
                    <div aria-label="课程分类" className="flex gap-1.5 overflow-x-auto max-w-full no-scrollbar p-1.5 bg-white/70 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800 rounded-2xl shadow-sm">
                        {categories.map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)} className={'shrink-0 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all '+(category===c?'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm':'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800')}>{c}</button>)}
                    </div>
                    <div role="group" aria-label="标签筛选" className="flex flex-wrap items-center gap-2 px-1">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0 mr-1">标签</span>
                        {tags.map(t => (
                            <button key={t} type="button" aria-pressed={tag===t} onClick={()=>setTag(t)}
                                className={'rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 '+(tag===t?'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/50 dark:border-blue-800 dark:text-blue-400':'bg-white/70 border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 dark:bg-slate-900/60 dark:border-slate-800 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:border-blue-900')}>
                                {t}
                            </button>
                        ))}
                    </div>
                    <div className="flex justify-end px-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">共 {results.length} 个 · 已添加 {addedCount} 个</span>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                    {results.map(subject=>{
                        const added=!isGuest && isMyBank(subject,choices);
                        const updateBadge=getBankUpdateLabel(subject.bankUpdatedAt);
                        const Icon=subject.id==='innovation'?Brain:BookOpen;
                        return <article key={subject.id} className="group relative overflow-hidden flex flex-col bg-white rounded-2xl sm:rounded-[2rem] p-5 sm:p-6 md:p-8 shadow-sm border-2 border-slate-100 hover:border-blue-200 hover:shadow-xl transition-all dark:bg-slate-900 dark:border-slate-800 dark:hover:border-blue-900/60 dark:shadow-none">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-12 -mt-12 opacity-50 blur-2xl dark:bg-blue-950/20 pointer-events-none"/>
                            <div className="relative flex items-center justify-between gap-2 mb-3 sm:mb-4">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center bg-indigo-100 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400"><Icon size={22}/></div>
                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                    {updateBadge&&<span className="px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/60">{updateBadge}</span>}
                                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">{subject.totalCount>0?subject.totalCount+' 题':subject.category}</span>
                                </div>
                            </div>
                            <h2 className="relative text-base sm:text-lg md:text-xl font-bold text-slate-800 dark:text-slate-100">{subject.name}</h2>
                            <p className="relative mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed dark:text-slate-400">{subject.description || subject.category || '内置题库'}</p>
                            {subject.contributor&&<p className="relative mt-2 text-xs text-slate-500 dark:text-slate-400">贡献者：{subject.contributor}</p>}
                            <div className="relative flex flex-wrap gap-1.5 mt-3 mb-5">
                                {getBankTags(subject,aiFiles).map(t=><span key={t} className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t}</span>)}
                            </div>
                            <button type="button" onClick={()=>onChange(subject.id,!added)} aria-label={(added?'移出首页：':'添加到首页：')+subject.name} className={'relative mt-auto w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all '+(added?'border-slate-200 text-slate-500 hover:text-red-600 dark:border-slate-700 dark:text-slate-400':'border-blue-100 bg-blue-50 text-blue-700 hover:border-blue-300 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400')}>
                                {added?<Check size={16}/>:<Plus size={16}/>} {added?'已添加 · 移出':'添加到首页'}
                            </button>
                        </article>;
                    })}
                </div>
                {!results.length && <div className="text-center py-14 text-sm text-slate-500 dark:text-slate-400">没有符合条件的题库</div>}
            </div>
        </main>
    );
}
