import { CorrectionAdoptionNotice } from './components/CorrectionAdoptionNotice.jsx';
import { ExamUpdateReminder } from './components/ExamUpdateReminder.jsx';
import { shouldAutoShowExamReminder } from './components/examReminder.js';
import { AppShell } from './components/layout/AppShell';
import { NavBar, NavDataMenu, NAV_MENU_ITEM_CLASS } from './components/layout/NavBar.jsx';
import { Banner } from './components/ui/Banner.jsx';
import { Button, IconButton } from './components/ui/Button.jsx';
import { cn } from './components/ui/styles.js';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { createModalLoader, useIdlePrefetch } from './components/usePreloadedLazy.js';
import { clearCustomExtensionDraft } from './utils/extensionCustomImport.js';
import { BankSquare } from './components/BankSquare.jsx';
import { BankContribution } from './components/BankContribution.jsx';
import { PrivateBankManager } from './components/PrivateBankManager.jsx';
import { isMyBank, readBankChoices, writeBankChoice } from './utils/myBanks.js';
import { BookOpen, Brain, LibraryBig, MinusCircle, ChevronLeft, ChevronRight, DownloadCloud, FileDown, FileUp, GraduationCap, Loader2, Settings, Trash2, UploadCloud, User, Users, Eye, Wand2, Star, X, RefreshCw, Database, PencilLine, LogOut, LogIn, Clock } from 'lucide-react';
import mottos from './data/mottos.json';
import { formatDate } from './utils/date';
import { displayOnlineCount, displayMetricCount } from './utils/siteMetrics';
import { CURRENT_APP_VERSION } from './config/quizConfig';
import { useStudyTimeSummary } from './utils/studyTime';
import { formatStudyTime, localDateKey } from './utils/studyTimeIntervals.js';

// 三个弹窗按需加载：空闲时预取，点击时若还没就绪先等加载完，再开始打开过渡。
const uploadModal = createModalLoader(() => import('./CustomUploadModal.jsx'));
const aiModal = createModalLoader(() => import('./AIQuestionModal.jsx'));
const apiSettingsModal = createModalLoader(() => import('./ApiSettingsModal.jsx'));
export const SubjectSelector = ({ 
    allSubjects, 
    showUploadModal, 
    setShowUploadModal, 
    showAiModal,
    setShowAiModal,
    showApiSettingsModal,
    setShowApiSettingsModal,
    setSelectedSubject, 
    handleDeleteCustomSubject, 
    customSubjects, 
    setCustomSubjects, 
    safeSet, 
    getBankCacheKey,
    currentUser,
    onLogout,
    onManualSync,
    onManualRestore,
    onForceRefresh,
    onExport,
    syncStatus,
    onRequireLogin,
    onUnlockPrivateBank,
    onTrialProgress,
    onTrialResume,
    onlineCount,
    siteMetrics,
    showStarNotice,
    onDismissStarNotice,
}) => {
    const isGuest = !currentUser;
    const {days:studyDays}=useStudyTimeSummary(currentUser);
    const todayStudyTime=studyDays[localDateKey()]?.total||0;
    const importInputRef = useRef(null);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshError, setRefreshError] = useState('');
    const handleRefresh = async () => {
        if (refreshing) return;
        setRefreshing(true);
        setRefreshError('');
        try { await onForceRefresh(); }
        catch { setRefreshError('缓存更新失败，请检查网络后重试。'); setRefreshing(false); }
    };
    const [params, setParams] = useSearchParams();
    const fromExtensionImport = params.get('import') === 'extension';
    // 独立路由 /?view=bank-square：直接渲染公开题库广场，与首页的投稿入口共用同一套组件。
    const inSquare = !fromExtensionImport && params.get('view') === 'bank-square';
    const squareTransitionRef = useRef(null);
    const navigateSquare = (opening) => {
        if (squareTransitionRef.current) return;
        // React Router 必须使用自己的 flushSync 导航选项，确保新页面在 View Transition 新快照前提交。
        const update = () => setParams(previous => {
            const next = new URLSearchParams(previous);
            if (opening) next.set('view', 'bank-square');
            else {
                next.delete('view');
                next.delete('contribute');
            }
            return next;
        }, { replace: !opening, flushSync: true });
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            update();
            return;
        }
        const transition = document.startViewTransition(update);
        squareTransitionRef.current = transition;
        const clear = () => {
            if (squareTransitionRef.current === transition) squareTransitionRef.current = null;
        };
        transition.finished.then(clear, clear);
        transition.ready.catch(() => {});
    };
    const closeSquare = () => navigateSquare(false);
    // 扩展投稿、扩展交接等入口仍带 view=bank-square：在首页直接展开题库广场的投稿与管理区。
    const [squareOpen, setSquareOpen] = useState(() => params.get('view') === 'bank-square');
    const closeExtensionImport = () => {
        clearCustomExtensionDraft();
        setParams(previous => {
            const next = new URLSearchParams(previous);
            next.delete('import');
            return next;
        }, {replace:true});
        setShowUploadModal(false);
    };
    const [bankChoices, setBankChoices] = useState(() => readBankChoices(currentUser?.id));
    const changeBank = (id, added) => {
        if (isGuest) { onRequireLogin(); return; }
        const next = writeBankChoice(bankChoices, id, added);
        try { localStorage.setItem('hf_my_banks_v1:' + currentUser.id, JSON.stringify(next)); } catch (err) { console.warn('题库列表保存失败', err); }
        setBankChoices(next);
    };
    const [initialContribution,setInitialContribution]=useState('');
    // 首页入口与广场根容器始终使用同一个 view-transition-name，由浏览器自动完成双向 Morph。
    const openSquare = () => {
        setInitialContribution('');
        navigateSquare(true);
    };
    const publicSubjects = useMemo(() => allSubjects.filter(subject => !subject.isCustom), [allSubjects]);
    const runLocalTransition = (callback) => {
        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.documentElement.classList.add('local-transition');
            const transition = document.startViewTransition(() => {
                flushSync(callback);
            });
            transition.finished.catch(()=>{}).finally(() => {
                document.documentElement.classList.remove('local-transition');
            });
        } else {
            callback();
        }
    };
    // 记住打开弹窗的触发按钮，用于关闭时反向 Morph 缩回
    const modalTriggerRef = useRef(null);
    // 从指定按钮位置展开弹窗（共享元素 Morph：按钮 → 弹窗）
    // preload 对应按需加载的弹窗：先等代码就绪再开始过渡，否则新画面里还没有弹窗，它会在过渡中途突然出现。
    // isMounted：判断弹窗组件是否已经挂进页面（拿到模块对象）；未就绪时过渡会闪，需要先等。
    const openModalFrom = async (buttonEl, setter, preload, isMounted = () => true) => {
        if (preload && !isMounted()) {
            buttonEl.setAttribute('aria-busy', 'true');
            try {
                await preload.load();
            } catch (error) {
                console.error('弹窗代码加载失败', error);
                window.alert('页面资源加载失败，请检查网络后重试。');
                return;
            } finally {
                buttonEl.removeAttribute('aria-busy');
            }
            // 等待期间按钮可能已经被卸载（例如菜单收起），这时做不了位移动画，直接打开。
            if (!document.contains(buttonEl)) {
                setter(true);
                return;
            }
            // 代码到达后组件还在下一帧才挂进页面；再等它就绪，避免过渡先开始。
            for (let frame = 0; !isMounted() && frame < 60; frame++) {
                await new Promise(resolve => requestAnimationFrame(resolve));
            }
        }
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setter(true);
            return;
        }
        modalTriggerRef.current = buttonEl;
        document.documentElement.classList.add('local-transition');
        buttonEl.style.viewTransitionName = 'modal';
        const t = document.startViewTransition(() => {
            flushSync(() => {
                buttonEl.style.viewTransitionName = '';
                setter(true);
            });
            // 过渡期间 CSS 入场动画是关掉的；过渡结束、标记移除时浏览器会让它们从头播放，弹窗就会再闪一次。
            // 这里给本次挂载的弹窗固定关掉，入场完全由视图过渡负责。
            document.querySelectorAll('.qbank-modal-panel, .qbank-modal-backdrop').forEach(el => { el.style.animation = 'none'; });
        });
        t.finished.catch(()=>{}).finally(() => {
            buttonEl.style.viewTransitionName = '';
            document.documentElement.classList.remove('local-transition');
        });
    };
    // 关闭弹窗，反向 Morph 缩回原触发按钮位置
    const closeModalTo = (callback) => {
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            callback();
            return;
        }
        const buttonEl = modalTriggerRef.current;
        document.documentElement.classList.add('local-transition');
        // 关键时序：
        // OLD 快照 → 只有弹窗内容 div 有 'modal' 名字（按钮没有）
        // flushSync 内：callback() 卸载弹窗（'modal' 名字随之消失）→ 再给按钮设置 'modal'
        // NEW 快照 → 只有按钮有 'modal' 名字（弹窗已不存在）
        // 浏览器自动做反向 Morph：全屏弹窗 → 按钮尺寸位置
        const t = document.startViewTransition(() => {
            flushSync(() => {
                callback();                               // ← 弹窗卸载，'modal' 名字消失
                if (buttonEl && document.contains(buttonEl)) {
                    buttonEl.style.viewTransitionName = 'modal'; // ← 现在只有按钮有这个名字
                }
            });
        });
        t.finished.catch(()=>{}).finally(() => {
            if (buttonEl) buttonEl.style.viewTransitionName = '';
            document.documentElement.classList.remove('local-transition');
            modalTriggerRef.current = null;
        });
    };
    // 弹窗组件：首屏空闲时预取代码，点击时直接渲染；未就绪时先等加载完成再开始过渡。
    useIdlePrefetch(uploadModal);
    useIdlePrefetch(aiModal);
    useIdlePrefetch(apiSettingsModal);
    // 弹窗组件：预取完成时直接同步渲染；还没预取到就先显示为「待加载」，代码到达后再挂进页面。
    const [uploadModalModule, setUploadModalModule] = useState(() => uploadModal.getModule());
    const [aiModalModule, setAiModalModule] = useState(() => aiModal.getModule());
    const [apiSettingsModalModule, setApiSettingsModalModule] = useState(() => apiSettingsModal.getModule());
    // 弹窗挂载时需要加载：此时通常按钮已显示忙碌状态，加载完成后把组件挂进页面。
    const mountModal = (show, loader, module, setModule) => {
        if (!show || module) return;
        loader.load().then(setModule, error => {
            console.error('弹窗代码加载失败', error);
            window.alert('页面资源加载失败，请检查网络后重试。');
        });
    };
    const CustomUploadModal = uploadModalModule?.default;
    const AIQuestionModal = aiModalModule?.default;
    const ApiSettingsModal = apiSettingsModalModule?.default;
    mountModal(showUploadModal || fromExtensionImport, uploadModal, uploadModalModule, setUploadModalModule);
    mountModal(showAiModal, aiModal, aiModalModule, setAiModalModule);
    mountModal(showApiSettingsModal, apiSettingsModal, apiSettingsModalModule, setApiSettingsModalModule);
    // 考前提醒：进入首页时自动弹出一次，可勾选不再自动弹出。
    const [showExamReminder, setShowExamReminder] = useState(shouldAutoShowExamReminder);
    // 未登录时点击内置题库：记录被点击的题库名并弹出登录提示。
    const [guestPrompt, setGuestPrompt] = useState(null);
    useEffect(() => {
        if (!guestPrompt) return undefined;
        const onKey = event => { if (event.key === 'Escape') setGuestPrompt(null); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [guestPrompt]);
    const [isEditingOrder, setIsEditingOrder] = useState(false);
    // 首页标题区的站点统计：宽屏竖排在右侧，窄屏自动换行显示在标题下方。
    const homeStats = [
        {icon: User, label: '在线', value: displayOnlineCount(onlineCount ?? siteMetrics?.onlineCount), title: '最近3分钟有活动的登录账号（显示下限为1）'},
        {icon: Eye, label: '累计浏览量', value: siteMetrics?.totalPageViews ?? null, title: '自统计功能上线以来的页面浏览次数，含游客'},
        {icon: Users, label: '累计注册人数', value: siteMetrics?.registeredCount ?? null, title: '已完成邮箱验证的账号总数'},
    ];
    const [editingSubject, setEditingSubject] = useState(null);

    // 从本地存储加载分类/简称/图标的属性覆盖
    const [overrides, setOverrides] = useState(() => {
        try {
            const raw = localStorage.getItem('hf_subject_overrides');
            return raw ? JSON.parse(raw) : {};
        } catch { return {}; }
    });

    // 从本地存储加载学科的自定义排列顺序
    const [sortOrder, setSortOrder] = useState(() => {
        try {
            const raw = localStorage.getItem('hf_subject_sort_order');
            return raw ? JSON.parse(raw) : [];
        } catch { return []; }
    });

    // 1. 合并自定义属性覆盖，并依据 sortOrder 进行用户排序，计算出定制后的科目列表
    const customizedSubjects = useMemo(() => {
        let list = allSubjects.filter(s => s.isCustom || (!isGuest && isMyBank(s, bankChoices))).map(s => {
            const override = overrides[s.id] || {};
            return {
                ...s,
                name: override.name || s.name,
                shortName: override.shortName || s.shortName,
                icon: override.icon || s.icon,
                category: override.category !== undefined ? override.category : (s.category || (s.isCustom ? '自建题库' : '官方课程'))
            };
        });

        if (sortOrder && sortOrder.length > 0) {
            const orderMap = {};
            sortOrder.forEach((id, index) => {
                orderMap[id] = index;
            });
            list.sort((a, b) => {
                const indexA = orderMap[a.id] !== undefined ? orderMap[a.id] : 999;
                const indexB = orderMap[b.id] !== undefined ? orderMap[b.id] : 999;
                return indexA - indexB;
            });
        } else {
            // 默认按最近刷题时间排序；从未刷过的题库保持原始顺序。
            list = [...list].sort((a, b) => {
                const timeA = a.lastBrushedTime ? new Date(a.lastBrushedTime).getTime() : 0;
                const timeB = b.lastBrushedTime ? new Date(b.lastBrushedTime).getTime() : 0;
                return timeB - timeA;
            });
        }
        return list;
    }, [allSubjects, overrides, sortOrder, bankChoices, isGuest]);

    // 恢复首页原有的手动排序能力；排序仅保存在本机，不影响学习记录。
    const handleMoveSubject = (id, direction) => {
        const currentIds = customizedSubjects.map(subject => subject.id);
        const index = currentIds.indexOf(id);
        const target = direction === 'left' ? index - 1 : index + 1;
        if (index < 0 || target < 0 || target >= currentIds.length) return;
        const nextIds = [...currentIds];
        [nextIds[index], nextIds[target]] = [nextIds[target], nextIds[index]];
        runLocalTransition(() => setSortOrder(nextIds));
        try { localStorage.setItem('hf_subject_sort_order', JSON.stringify(nextIds)); } catch { /* 本地存储不可用时仅保留本次状态 */ }
    };

    const handleResetCustomization = () => {
        if (!window.confirm('确定要重置所有题库的分类、名称和排序吗？学习记录不会受到影响。')) return;
        runLocalTransition(() => {
            setOverrides({});
            setSortOrder([]);
            setIsEditingOrder(false);
        });
        try {
            localStorage.removeItem('hf_subject_overrides');
            localStorage.removeItem('hf_subject_sort_order');
        } catch { /* 本地存储不可用时仅重置当前状态 */ }
    };

    // 动态从定制后的科目列表中收集所有现有分类
    const categories = useMemo(() => {
        const cats = new Set();
        cats.add('全部');
        customizedSubjects.forEach(s => {
            cats.add(s.category);
        });
        return Array.from(cats);
    }, [customizedSubjects]);


    const motto = useMemo(() => {
        const now = new Date();
        const seed = now.getHours() + now.getDate() * 24 + (now.getMonth() * 744);
        return mottos[seed % mottos.length];
    }, []);
    // 导航栏右侧：数据管理始终是菜单；设置入口在所有屏幕尺寸统一收进「设置」菜单。主题由导航栏外部入口独立控制。
    // 首页四类卡片共用的卡片外观：统一圆角、发丝边框，按压有反馈，悬停不再抬升。
    const cardClass = 'qb-press group relative overflow-hidden rounded-card border bg-white p-4 text-left sm:p-5 shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-900';
    const cardTile = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl';
    const pillClass = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-600 shadow-card dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300';

    // 独立路由的公开题库广场。
    if (inSquare) return <BankSquare subjects={allSubjects.filter(s => !s.isCustom)} choices={bankChoices} isGuest={isGuest} onChange={changeBank} onBack={closeSquare} onRequireLogin={onRequireLogin} onUnlockPrivateBank={onUnlockPrivateBank} onTrialProgress={onTrialProgress} onTrialResume={onTrialResume} currentUser={currentUser} customSubjects={customSubjects} initialContribution={initialContribution} extensionContribution={params.get('contribute')==='extension'} />;

    return (
        <>
            <AppShell>
                <main className="flex-1">
                    {/* Hero：状态、标识、格言与站点统计，之后直接进入提醒与题库列表。 */}
                    <section data-home-hero className="relative">
                        {/* 向上延伸到导航栏后面（54px 留白），避免顶部出现一条换色的横带。 */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[54px] h-[342px] bg-[radial-gradient(56%_90%_at_16%_0%,rgb(37_99_235/0.10),transparent_70%)] dark:bg-[radial-gradient(56%_90%_at_16%_0%,rgb(59_130_246/0.16),transparent_70%)]"/>
                        <div className="app-container relative pb-0 pt-5 sm:pb-0 sm:pt-9">
                            <div className="app-rise flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                            <div className="flex min-w-0 flex-col items-start gap-3 sm:gap-4">

                                {currentUser ? (
                                    <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[13px] font-semibold text-blue-800 shadow-card dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                                        <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"/>
                                        👋 欢迎回来，{currentUser.username}
                                    </div>
                                ) : null}
                                <div style={{'--i': 1}} className="flex items-center gap-3 sm:gap-4">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] sm:h-14 sm:w-14">
                                        <BookOpen size={26} className="sm:h-7 sm:w-7" aria-hidden="true"/>
                                    </span>
                                    <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <span className="text-[2rem] font-bold leading-[1.05] tracking-[-0.02em] text-slate-950 sm:text-5xl dark:text-slate-50">HFUT 刷题系统</span>
                                        <span title={`当前版本 v${CURRENT_APP_VERSION}`} className="rounded-md bg-slate-900/[.06] px-1.5 py-0.5 font-mono text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">v{CURRENT_APP_VERSION}</span>
                                    </h1>
                                </div>
                                <p data-home-motto style={{'--i': 2}} className="max-w-2xl text-[17px] font-medium leading-snug text-slate-700 sm:text-xl dark:text-slate-200">{motto}</p>
                                <NavBar floatingAfterAnchor leadActions={
                    // 数据管理只在首页有完整的题库与进度数据，放在快捷工具第二排。
                    <NavDataMenu dataMenu={{
                        sync: () => onManualSync(),
                        restore: () => onManualRestore(),
                        exportData: onExport,
                        importData: () => importInputRef.current?.click(),
                        syncing: syncStatus === 'uploading',
                        restoring: syncStatus === 'downloading',
                        cloudSync: Boolean(currentUser?.privacy?.cloudSync),
                    }}/>
                } settingsItems={({ close }) => (
                    <>
                        <button type="button" role="menuitem" onClick={event => { close(); openModalFrom(event.currentTarget, setShowApiSettingsModal, apiSettingsModal, () => Boolean(apiSettingsModalModule)); }} className={NAV_MENU_ITEM_CLASS}>
                            <Settings size={16} aria-hidden="true"/><span>API 设置</span>
                        </button>
                        <button type="button" role="menuitem" onClick={() => { close(); handleRefresh(); }} disabled={refreshing} aria-busy={refreshing} title="重新获取网站资源和内置题库，不删除学习记录" className={NAV_MENU_ITEM_CLASS}>
                            <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : undefined}/><span>{refreshing ? '正在更新…' : '强制刷新'}</span>
                        </button>
                        <div className="my-1.5 border-t border-slate-100 pt-1 dark:border-slate-800">
                            {currentUser ? (
                                <button type="button" role="menuitem" onClick={() => { close(); if (window.confirm('确定要退出当前账号登录吗？')) onLogout(); }} className={NAV_MENU_ITEM_CLASS + ' !text-red-600 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-950/40'}>
                                    <LogOut size={16} aria-hidden="true"/><span>退出登录</span>
                                </button>
                            ) : (
                                <button type="button" role="menuitem" onClick={() => { close(); onRequireLogin(); }} className={NAV_MENU_ITEM_CLASS}>
                                    <LogIn size={16} aria-hidden="true"/><span>去登录</span>
                                </button>
                            )}
                        </div>
                    </>
                )} />

                                {/* 宽屏的统计信息竖排在右侧，这里只在窄屏显示。 */}
                                <div style={{'--i': 4}} className="stats-line -mx-4 flex w-[calc(100%+2rem)] flex-wrap gap-2 px-4 sm:mx-0 sm:w-full sm:px-0 xl:hidden">
                                    {homeStats.map(({icon:Icon,label,value,title})=>(
                                        <span key={label} title={title} className={pillClass}>
                                            <Icon size={14} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
                                            <span>{label}：</span><strong className="font-semibold text-slate-900 dark:text-slate-50">{displayMetricCount(value)}</strong>
                                        </span>
                                    ))}
                                    <a href="#/report" title="查看每日学习时长" className={pillClass}>
                                        <Clock size={14} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
                                        <span>今日学习：</span><strong className="font-semibold text-slate-900 dark:text-slate-50">{formatStudyTime(todayStudyTime)}</strong>
                                    </a>
                                </div>
                            </div>
                            {/* 宽屏：统计信息竖排在标题右侧 */}
                            <div style={{'--i': 4}} className="hidden shrink-0 flex-col gap-2 xl:flex">
                                {homeStats.map(({icon:Icon,label,value,title})=>(
                                    <span key={label} title={title} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-600 shadow-card dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                                        <Icon size={15} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
                                        <span>{label}：</span><strong className="ml-auto font-semibold tabular-nums text-slate-900 dark:text-slate-50">{displayMetricCount(value)}</strong>
                                    </span>
                                ))}
                                <a href="#/report" title="查看每日学习时长" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-600 shadow-card transition-colors hover:border-blue-300 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:text-blue-300">
                                    <Clock size={15} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
                                    <span>今日学习：</span><strong className="ml-auto font-semibold tabular-nums text-slate-900 dark:text-slate-50">{formatStudyTime(todayStudyTime)}</strong>
                                </a>
                            </div>
                            </div>
                        </div>
                    </section>

                    {/* 提醒与通知：考前提醒改为进入页面时的弹窗，这里只放其余通知。 */}
                    <div className="app-container mt-0 flex flex-col gap-3 sm:mt-4 xl:flex-row xl:items-stretch">
                        <CorrectionAdoptionNotice key={String(currentUser?.id??'guest')} user={currentUser}/>
                        {showStarNotice && (
                            <Banner role="status" tone="info" icon={Star} className="w-full min-w-0 xl:flex-1"
                                actions={<IconButton label="关闭 GitHub Star 通知" onClick={onDismissStarNotice} className="-mr-2 -mt-1 h-9 w-9 text-slate-400 hover:bg-blue-50 hover:text-slate-700 dark:hover:bg-blue-900/50 dark:hover:text-slate-200 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10"><X size={16} aria-hidden="true"/></IconButton>}>
                                <span className="block text-sm leading-6">觉得有用？欢迎来 <a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400">GitHub Star</a>！</span>
                            </Banner>
                        )}
                        {refreshError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{refreshError}</p>}
                    </div>

                    {/* 首页只保留常用操作入口；完整内置题库目录统一放在题库广场。 */}
                    <section className="app-container pb-10 pt-0">
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:flex lg:flex-wrap lg:items-center lg:justify-end">
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" onClick={openSquare} data-bank-square-trigger="true" style={{ viewTransitionName: 'card-bank-square' }} title="浏览公开题库、私有题库与投稿管理">
                                <LibraryBig size={16} aria-hidden="true"/>题库广场
                            </Button>
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" aria-pressed={isEditingOrder} onClick={() => setIsEditingOrder(value => !value)}>
                                <PencilLine size={16} aria-hidden="true"/>{isEditingOrder ? '完成整理' : '整理排序'}
                            </Button>
                            {isEditingOrder && <Button size="md" variant="secondary" className="w-full lg:w-auto" onClick={handleResetCustomization}>恢复默认</Button>}
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" title="支持 JSON 或 Excel 格式，纯离线安全使用" onClick={(e) => openModalFrom(e.currentTarget, setShowUploadModal, uploadModal, () => Boolean(uploadModalModule))}>
                                <UploadCloud size={16} aria-hidden="true"/>上传题库
                            </Button>
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" title="独立页面填写 API 与资料，支持提示词复制和直连生成" onClick={(e) => openModalFrom(e.currentTarget, setShowAiModal, aiModal, () => Boolean(aiModalModule))}>
                                <Wand2 size={16} aria-hidden="true"/>AI 出题
                            </Button>
                        </div>

                        <div data-home-grid className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                            {isGuest && customizedSubjects.length === 0 && (
                                <section data-guest-onboarding aria-labelledby="guest-onboarding-title"
                                    className="relative isolate col-span-full overflow-hidden rounded-[1.75rem] border border-blue-100 bg-gradient-to-br from-white via-blue-50/90 to-indigo-50/80 p-5 shadow-lg shadow-blue-100/60 sm:p-7 dark:border-blue-900/50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 dark:shadow-black/20">
                                    <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-400/10"/>
                                    <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-52 w-52 rounded-full bg-indigo-400/10 blur-3xl dark:bg-indigo-400/10"/>
                                    <div className="relative grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-8">
                                        <div className="min-w-0">
                                            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-xs font-semibold text-blue-700 shadow-sm dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                                                <span className="h-2 w-2 rounded-full bg-blue-500"/>
                                                访客模式 · 新手指引
                                            </span>
                                            <h2 id="guest-onboarding-title" className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-slate-50">
                                                欢迎来到 Qbank
                                            </h2>
                                            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base dark:text-slate-300">
                                                登录后即可添加内置题库，并在不同设备间同步学习记录。暂时不登录也没关系，可以先浏览题库广场，或导入自己的题库开始练习。
                                            </p>
                                            <div className="mt-5 flex flex-wrap items-center gap-3">
                                                <Button size="lg" variant="primary" onClick={onRequireLogin}>
                                                    <LogIn size={18} aria-hidden="true"/>登录 / 注册
                                                </Button>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">游客也可以使用自定义导入的本地题库</span>
                                            </div>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <button type="button" onClick={openSquare}
                                                className="qb-press group flex min-h-28 min-w-0 items-center gap-3 rounded-2xl border border-blue-200/80 bg-white/90 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-blue-900/50 dark:bg-slate-900/80 dark:hover:border-blue-700">
                                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                                    <LibraryBig size={23} aria-hidden="true"/>
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block font-bold text-slate-900 dark:text-slate-100">题库广场</span>
                                                    <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">浏览公开题库，登录后添加到首页</span>
                                                </span>
                                                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600"/>
                                            </button>
                                            <button type="button" onClick={event => openModalFrom(event.currentTarget, setShowUploadModal, uploadModal, () => Boolean(uploadModalModule))}
                                                className="qb-press group flex min-h-28 min-w-0 items-center gap-3 rounded-2xl border border-emerald-200/80 bg-white/90 p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-emerald-900/50 dark:bg-slate-900/80 dark:hover:border-emerald-700">
                                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                                    <UploadCloud size={23} aria-hidden="true"/>
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block font-bold text-slate-900 dark:text-slate-100">自定义导入</span>
                                                    <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">上传 JSON / Excel，无需登录即可本地刷题</span>
                                                </span>
                                                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600"/>
                                            </button>
                                        </div>
                                    </div>
                                </section>
                            )}
                            {customizedSubjects.map(subject => {
                                const isCustom = subject.isCustom;
                                const isInnovation = subject.id === 'innovation';
                                const Icon = isCustom ? GraduationCap : (isInnovation ? Brain : BookOpen);
                                const disabledForGuest = isGuest && !isCustom;
                                return (
                                    <div
                                        key={subject.id}
                                        style={{ viewTransitionName: `card-${subject.id}` }}
                                        role="button"
                                        tabIndex={0}
                                        aria-disabled={disabledForGuest || undefined}
                                        onClick={async () => {
                                            if (isEditingOrder) return;
                                            if (disabledForGuest) {
                                                setGuestPrompt(subject.name);
                                                return;
                                            }
                                            setSelectedSubject(subject.id);
                                        }}
                                        onKeyDown={(e) => {
                                            if (!isEditingOrder && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                                e.preventDefault();
                                                if (disabledForGuest) {
                                                    setGuestPrompt(subject.name);
                                                    return;
                                                }
                                                setSelectedSubject(subject.id);
                                            }
                                        }}
                                        className={cn(cardClass, disabledForGuest
                                            ? 'border-slate-200/70 opacity-60'
                                            : 'cursor-pointer hover:border-blue-300 hover:shadow-pop dark:hover:border-blue-900/70 dark:hover:shadow-none')}
                                    >
                                        <div className="absolute right-3 top-3 z-20 flex items-center gap-1">
                                            <button type="button" onClick={e => { e.stopPropagation(); openModalFrom(e.currentTarget, () => setEditingSubject(subject)); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-900/[.06] hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-slate-200" title="编辑分类和属性" aria-label={'编辑分类和属性：' + subject.name}>
                                                <Settings size={18} aria-hidden="true"/>
                                            </button>
                                            {!isCustom && currentUser && (
                                                <button type="button" onClick={e => { e.stopPropagation(); changeBank(subject.id, false); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400" title="移出首页（保留学习记录）" aria-label={'移出首页：' + subject.name}>
                                                    <MinusCircle size={18} aria-hidden="true"/>
                                                </button>
                                            )}
                                            {isCustom && currentUser && (
                                                <button type="button" onClick={e => { e.stopPropagation(); setInitialContribution(subject.id); setSquareOpen(true); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-blue-950/50 dark:hover:text-blue-300" title="贡献至题库广场" aria-label={'贡献题库：' + subject.name}>
                                                    <UploadCloud size={18} aria-hidden="true"/>
                                                </button>
                                            )}
                                            {isCustom && (
                                                <button type="button" onClick={e => { e.stopPropagation(); handleDeleteCustomSubject(e, subject.id); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400" title="删除该自定义学科" aria-label={'删除该自定义学科：' + subject.name}>
                                                    <Trash2 size={18} aria-hidden="true"/>
                                                </button>
                                            )}
                                        </div>
                                        <div className="relative z-10">
                                            <div className={cn(cardTile, 'mb-3 sm:mb-4', isCustom ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' : (isInnovation ? 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'))}>
                                                {isCustom ? <span className="text-2xl leading-none">{subject.icon}</span> : <Icon size={24} aria-hidden="true"/>}
                                            </div>
                                            <h2 className="text-[17px] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName || subject.name}</h2>
                                            <p className="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-400">
                                                {isCustom
                                                    ? '用户自定义本地上传题库，纯离线安全刷题'
                                                    : (subject.description || '涵盖课程核心题库内容')}
                                            </p>
                                            {/* 刷题进度 */}
                                            <div className="mt-3 space-y-1.5 select-none">
                                                <div className="flex justify-between items-center gap-2 text-xs">
                                                    <span className="text-slate-600 dark:text-slate-400">刷题进度</span>
                                                    <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                                                        {subject.totalCount > 0
                                                            ? `${subject.brushedCount || 0} / ${subject.totalCount} (${Math.min(100, Math.round(((subject.brushedCount || 0) / subject.totalCount) * 100))}%)`
                                                            : `已刷 ${subject.brushedCount || 0} 题`}
                                                    </span>
                                                </div>
                                                {subject.totalCount > 0 && (
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-600/15 dark:bg-blue-400/20">
                                                        <div className="h-full rounded-full bg-blue-600 transition-[width] duration-500 dark:bg-blue-400" style={{ width: `${Math.min(100, Math.round(((subject.brushedCount || 0) / subject.totalCount) * 100))}%` }}/>
                                                    </div>
                                                )}
                                            </div>
                                            {/* 掌握进度 */}
                                            <div className="mt-3 space-y-1.5 select-none">
                                                <div className="flex justify-between items-center gap-2 text-xs">
                                                    <span className="text-slate-600 dark:text-slate-400">掌握进度</span>
                                                    <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                                                        {subject.totalCount > 0
                                                            ? `${subject.masteredCount || 0} / ${subject.totalCount} (${Math.min(100, Math.round(((subject.masteredCount || 0) / subject.totalCount) * 100))}%)`
                                                            : `已掌握 ${subject.masteredCount || 0} 题`}
                                                    </span>
                                                </div>
                                                {subject.totalCount > 0 && (
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-600/15 dark:bg-emerald-400/20">
                                                        <div className="h-full rounded-full bg-emerald-600 transition-[width] duration-500 dark:bg-emerald-400" style={{ width: `${Math.min(100, Math.round(((subject.masteredCount || 0) / subject.totalCount) * 100))}%` }}/>
                                                    </div>
                                                )}
                                            </div>

                                            {subject.lastBrushedTime && (
                                                <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 select-none dark:border-slate-800 dark:text-slate-400">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400"/>
                                                    <span>最近刷题: {formatDate(subject.lastBrushedTime)}</span>
                                                </div>
                                            )}
                                        </div>
                                        {isEditingOrder && (
                                            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 rounded-card bg-slate-950/45 backdrop-blur-[2px]">
                                                <div className="flex items-center gap-3">
                                                    <button type="button" onClick={e => { e.stopPropagation(); handleMoveSubject(subject.id, 'left'); }} disabled={customizedSubjects.findIndex(item => item.id === subject.id) === 0} aria-label={'将题库前移：' + subject.name} className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-800 shadow-md disabled:opacity-40 dark:bg-slate-800 dark:text-slate-100">
                                                        <ChevronLeft size={20} aria-hidden="true"/>
                                                    </button>
                                                    <button type="button" onClick={e => { e.stopPropagation(); handleMoveSubject(subject.id, 'right'); }} disabled={customizedSubjects.findIndex(item => item.id === subject.id) === customizedSubjects.length - 1} aria-label={'将题库后移：' + subject.name} className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-800 shadow-md disabled:opacity-40 dark:bg-slate-800 dark:text-slate-100">
                                                        <ChevronRight size={20} aria-hidden="true"/>
                                                    </button>
                                                </div>
                                                <span className="rounded-full bg-slate-900/70 px-3 py-1 text-xs font-semibold text-white">{subject.category || '未分类'} · 调整顺序</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {squareOpen && (
                                <section aria-label="题库分享与管理" className="col-span-full grid min-w-0 grid-cols-1 items-stretch gap-3 sm:grid-cols-2 md:gap-4">
                                    <div className="flex min-w-0 flex-col rounded-card border border-slate-200/90 bg-white p-3.5 shadow-card sm:p-4 dark:border-slate-800 dark:bg-slate-900">
                                        <BankContribution key={params.get('contribute')==='extension'?'extension':initialContribution||'new'} customSubjects={customSubjects} initialSubject={initialContribution} fromExtension={params.get('contribute')==='extension'} officialSubjects={publicSubjects} user={currentUser} onRequireLogin={onRequireLogin}/>
                                    </div>
                                    <PrivateBankManager subjects={allSubjects.filter(subject => subject.privateBank)} customSubjects={customSubjects} choices={bankChoices} isGuest={isGuest} onRequireLogin={onRequireLogin} onChange={changeBank} onUnlockPrivateBank={onUnlockPrivateBank}/>
                                </section>
                            )}
                        </div>
                    </section>
                </main>
            </AppShell>
            <ExamUpdateReminder open={showExamReminder} onClose={() => setShowExamReminder(false)}/>


                    
            {/* 未登录时点击内置题库的提示：直接引导登录，不常驻在页面上。 */}
            {guestPrompt && (
                <div className="qbank-modal-backdrop fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4 dark:bg-black/70" onClick={() => setGuestPrompt(null)}>
                    <div role="dialog" aria-modal="true" aria-labelledby="guest-prompt-title" onClick={event => event.stopPropagation()}
                        className="qbank-modal-panel flex w-full max-w-md flex-col rounded-t-card border border-slate-200/90 bg-white p-5 pb-[max(1.25rem,var(--qbank-safe-bottom))] shadow-pop sm:rounded-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><LogIn size={22} aria-hidden="true"/></span>
                            <h2 id="guest-prompt-title" className="min-w-0 flex-1 pt-1.5 text-[17px] font-semibold leading-6 text-slate-950 dark:text-slate-50">登录后即可开始「{guestPrompt}」</h2>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">未登录时只能使用自己上传的本地题库。登录后可以使用全部内置题库，学习记录也会随账号同步。</p>
                        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button variant="ghost" onClick={() => setGuestPrompt(null)}>再看看</Button>
                            <Button variant="primary" onClick={() => { setGuestPrompt(null); onRequireLogin(); }}>
                                <LogIn size={16} aria-hidden="true"/>去登录
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {(showUploadModal || fromExtensionImport) && CustomUploadModal && (
                <Suspense fallback={null}>
                    <CustomUploadModal
                        key={fromExtensionImport?'extension-custom':'manual-custom'}
                        show={showUploadModal || fromExtensionImport}
                        fromExtension={fromExtensionImport}
                        existingCategories={categories}
                        onClose={() => fromExtensionImport ? closeExtensionImport() : closeModalTo(() => setShowUploadModal(false))}
                        onUploadComplete={async (newSubject, bankData) => {
                            const updated = [...customSubjects, newSubject];
                            await safeSet(getBankCacheKey(newSubject.id), bankData);
                            await safeSet('custom_subjects_list', updated);
                            setCustomSubjects(updated);
                            if(fromExtensionImport) {
                                closeExtensionImport();
                                setSelectedSubject(newSubject.id);
                                return;
                            }
                            runLocalTransition(() => {
                                setShowUploadModal(false);
                                setSelectedSubject(newSubject.id);
                            });
                        }}
                    />
                </Suspense>
            )}
            {showAiModal && AIQuestionModal && (
                <Suspense fallback={null}>
                    <AIQuestionModal
                        show={showAiModal}
                        existingCategories={categories}
                        onClose={() => closeModalTo(() => setShowAiModal(false))}
                        onUploadComplete={(newSubject, bankData) => {
                            const updated = [...customSubjects, newSubject];
                            setCustomSubjects(updated);
                            safeSet('custom_subjects_list', updated);
                            safeSet(getBankCacheKey(newSubject.id), bankData);
                            runLocalTransition(() => {
                                setShowAiModal(false);
                                setSelectedSubject(newSubject.id);
                            });
                        }}
                    />
                </Suspense>
            )}
            {showApiSettingsModal && ApiSettingsModal && (
                <Suspense fallback={null}>
                    <ApiSettingsModal
                        show={showApiSettingsModal}
                        onClose={() => closeModalTo(() => setShowApiSettingsModal(false))}
                    />
                </Suspense>
            )}
            <EditSubjectModal
                key={editingSubject?.id || 'none'}
                show={editingSubject !== null}
                subject={editingSubject}
                existingCategories={categories}
                onClose={() => closeModalTo(() => setEditingSubject(null))}
                onSave={(id, newAttrs) => {
                    const newOverrides = {
                        ...overrides,
                        [id]: newAttrs
                    };
                    localStorage.setItem('hf_subject_overrides', JSON.stringify(newOverrides));
                    closeModalTo(() => {
                        setOverrides(newOverrides);
                        setEditingSubject(null);
                    });
                }}
            />
        </>
    );
};

// ✏️ 学科属性及分类高级编辑器模态框 (高档毛玻璃感 UI)
const EditSubjectModal = ({ show, subject, onSave, onClose, existingCategories }) => {
    const [name, setName] = useState(subject?.name || '');
    const [shortName, setShortName] = useState(subject?.shortName || '');
    const [icon, setIcon] = useState(subject?.icon || '');
    const [category, setCategory] = useState(subject?.category || '');

    if (!show || !subject) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(subject.id, { name, shortName, icon, category });
    };

    return (
        <div style={{ viewTransitionName: 'modal-backdrop' }} className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-4">
            <div style={{ viewTransitionName: 'modal' }} className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/50 dark:border-slate-800/80 rounded-card p-6 sm:p-8 max-w-md w-full shadow-pop relative">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <span>✏️ 编辑题库属性</span>
                    </h3>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 border-0 bg-transparent cursor-pointer text-xl outline-none"
                    >
                        ✕
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                    <div>
                        <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">分类名称 (直接在下方输入框打字创建新分类)</label>
                        <input
                            type="text"
                            required
                            placeholder="如: 公共课程, 思想政治, 大三课程"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 dark:bg-slate-950/40 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-800 dark:text-slate-200"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                        />
                        {/* 常用分类快捷填入 */}
                        {existingCategories && existingCategories.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">常用:</span>
                                {existingCategories.filter(c => c !== '全部').map(c => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setCategory(c)}
                                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-colors"
                                    >
                                        {c}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-1">
                            <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">图标 (Emoji)</label>
                            <input
                                type="text"
                                required
                                placeholder="🚀"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 dark:bg-slate-950/40 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 text-center outline-none text-base font-bold text-slate-800 dark:text-slate-200"
                                value={icon}
                                onChange={(e) => setIcon(e.target.value)}
                            />
                        </div>
                        <div className="col-span-2">
                            <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">显示简称</label>
                            <input
                                type="text"
                                required
                                placeholder="如: 毛概"
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 dark:bg-slate-950/40 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-800 dark:text-slate-200"
                                value={shortName}
                                onChange={(e) => setShortName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">题库全称</label>
                        <input
                            type="text"
                            required
                            placeholder="如: 创新创业基础习题"
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 dark:bg-slate-950/40 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium text-slate-800 dark:text-slate-200"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors border-0 cursor-pointer text-sm"
                        >
                            取消
                        </button>
                        <button
                            type="submit"
                            className="py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all border-0 cursor-pointer text-sm"
                        >
                            保存修改
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
