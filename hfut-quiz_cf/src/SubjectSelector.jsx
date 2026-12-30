import { CorrectionAdoptionNotice } from './components/CorrectionAdoptionNotice.jsx';
import { ExamUpdateReminder } from './components/ExamUpdateReminder.jsx';
import { isAnnouncementDismissed } from './components/examReminder.js';
import { AppShell } from './components/layout/AppShell';
import { PageNav } from './components/layout/AppLayout.jsx';
import { navigateStudyPage } from './utils/studyNavigation.js';
import { Banner } from './components/ui/Banner.jsx';
import { Button, IconButton } from './components/ui/Button.jsx';
import { cn } from './components/ui/styles.js';
import {Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {createModalLoader,useModalModule} from './components/usePreloadedLazy.js';
import {LazyModalLoading} from './components/LazyModalLoading.jsx';
import {motionAllowed,useSharedModalTransition} from './utils/studyMotion.js';
import {SPRING_POP,clearAnimeStyles,runAnime,useAnimeCountUpRef,useAnimeStaggerEntrance} from './utils/animeMotion.js';
import { clearCustomExtensionDraft } from './utils/extensionCustomImport.js';
import { isMyBank } from './utils/myBanks.js';
import { BookOpen, Brain, LibraryBig, MinusCircle, ChevronLeft, ChevronRight, DownloadCloud, FileDown, FileUp, GraduationCap, Loader2, Settings, Trash2, UploadCloud, User, Users, Eye, Wand2, Star, X, RefreshCw, Database, PencilLine, LogOut, LogIn, Clock } from 'lucide-react';
import mottos from './data/mottos.json';
import { formatDate } from './utils/date';
import { displayMetricCount } from './utils/siteMetrics';
import { CURRENT_APP_VERSION } from './config/quizConfig';
import { useStudyTimeSummary } from './utils/studyTime';
import { formatStudyTime, localDateKey } from './utils/studyTimeIntervals.js';

// 三个弹窗按需加载：点击时立即打开加载态并同步拉取代码，过渡完成后切换至正式弹窗。
const uploadModal = createModalLoader(() => import('./CustomUploadModal.jsx'));
const aiModal = createModalLoader(() => import('./AIQuestionModal.jsx'));
const apiSettingsModal = createModalLoader(() => import('./ApiSettingsModal.jsx'));

function AnimatedMetricValue({ value }) {
    const ref = useAnimeCountUpRef(value, { format: displayMetricCount, duration: 950, skipDuringVt: false });
    return <>
        <span ref={ref} aria-hidden="true" />
        <span className="sr-only">{displayMetricCount(value)}</span>
    </>;
}

function AnimatedProgressText({ count, total, emptyPrefix }) {
    const safeCount = Number.isFinite(count) ? count : 0;
    const safeTotal = Number.isFinite(total) ? total : 0;
    const format = n => (safeTotal > 0
        ? `${n}/${safeTotal} · ${Math.min(100, Math.round((n / safeTotal) * 100))}%`
        : `${emptyPrefix} ${n} 题`);
    const ref = useAnimeCountUpRef(safeCount, { format, duration: 860, skipDuringVt: false });
    return <>
        <span ref={ref} aria-hidden="true" />
        <span className="sr-only">{format(safeCount)}</span>
    </>;
}

function AnimatedProgressBar({ percent, className, title }) {
    const ref = useRef(null);
    const hasPlayedRef = useRef(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || hasPlayedRef.current || percent <= 0 || !motionAllowed()) return undefined;
        el.style.transformOrigin = 'left center';
        el.style.transform = 'scaleX(0)';
        let started = false;
        let stop = () => {};
        const frame = window.requestAnimationFrame(() => {
            if (!ref.current || !motionAllowed()) {
                clearAnimeStyles(el, ['transform', 'transformOrigin', 'scale']);
                return;
            }
            started = true;
            stop = runAnime(
                ref.current,
                {
                    scaleX: [0, 1],
                    duration: 860,
                    ease: 'outCubic',
                    onComplete: () => { hasPlayedRef.current = true; },
                },
                { clearProps: true, skipDuringVt: false },
            );
        });
        return () => {
            window.cancelAnimationFrame(frame);
            if (started) stop();
            else clearAnimeStyles(el, ['transform', 'transformOrigin', 'scale']);
        };
    }, [percent]);
    return <div ref={ref} className={className} style={{ width: `${percent}%` }} title={title} />;
}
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
    onForceRefresh,
    onRequireLogin,
    bankChoices,
    changeBank,
    navActions,
    navLeadActions,
    siteMetrics,
    announcements = [],
    showStarNotice,
    onDismissStarNotice,
}) => {
    const isGuest = !currentUser;
    const {days:studyDays}=useStudyTimeSummary(currentUser);
    const todayStudyTime=studyDays[localDateKey()]?.total||0;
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
    const navigate = useNavigate();
    const openSquare = () => navigateStudyPage(navigate, '/square');
    const closeExtensionImport = () => {
        clearCustomExtensionDraft();
        setParams(previous => {
            const next = new URLSearchParams(previous);
            next.delete('import');
            return next;
        }, {replace:true});
        setShowUploadModal(false);
    };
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
    const sharedModalTransition = useSharedModalTransition();
    const guestModalTransition = useSharedModalTransition();
    const openModalFrom = (buttonEl, setter, preload, setModule) => sharedModalTransition.open(
        buttonEl,
        () => setter(true),
        preload ? { preload, setModule, immediate: true } : undefined,
    );
    const closeModalTo = (callback) => sharedModalTransition.close(callback);
    // 用户打开时才加载导入、AI 出题和设置代码，沿用原有弹窗过渡。
    const [uploadModalModule, setUploadModalModule, uploadModalLoader] = useModalModule(showUploadModal || fromExtensionImport, uploadModal, {
        silentError: true,
        waitForTransition: sharedModalTransition.waitForTransition,
    });
    const [aiModalModule, setAiModalModule, aiModalLoader] = useModalModule(showAiModal, aiModal, {
        silentError: true,
        waitForTransition: sharedModalTransition.waitForTransition,
    });
    const [apiSettingsModalModule, setApiSettingsModalModule, apiSettingsModalLoader] = useModalModule(showApiSettingsModal, apiSettingsModal, {
        silentError: true,
        waitForTransition: sharedModalTransition.waitForTransition,
    });
    const CustomUploadModal = uploadModalModule?.default;
    const AIQuestionModal = aiModalModule?.default;
    const ApiSettingsModal = apiSettingsModalModule?.default;
    // 动态公告按优先级显示；关闭只影响当前页面，勾选「不再自动弹出」才写入本地记录。
    const [closedAnnouncementIds, setClosedAnnouncementIds] = useState(() => new Set());
    const activeModalAnnouncement = announcements.find(item =>
        item?.placement === 'modal' && !isAnnouncementDismissed(item) && !closedAnnouncementIds.has(item.id)
    ) || null;
    const closeActiveModalAnnouncement = () => {
        if (!activeModalAnnouncement) return;
        setClosedAnnouncementIds(previous => new Set([...previous, activeModalAnnouncement.id]));
    };
    // 未登录时点击内置题库：记录被点击的题库名并弹出登录提示。
    const [guestPrompt, setGuestPrompt] = useState(null);
    useEffect(() => {
        if (!guestPrompt) return undefined;
        const onKey = event => { if (event.key === 'Escape') setGuestPrompt(null); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [guestPrompt]);
    const [isEditingOrder, setIsEditingOrder] = useState(false);
    const brandIconRef = useRef(null);
    useLayoutEffect(() => {
        if (!brandIconRef.current) return undefined;
        return runAnime(brandIconRef.current, {
            scale: [0.75, 1],
            rotate: [-10, 0],
            opacity: [0, 1],
            ease: SPRING_POP(),
        });
    }, []);
    const heroStatsDesktopRef = useAnimeStaggerEntrance([], { selector: ':scope > *', y: 14, scale: 0.96, duration: 320, staggerMs: 40, maxItems: 6, once: true });
    const heroStatsMobileRef = useAnimeStaggerEntrance([], { selector: ':scope > *', y: 14, scale: 0.96, duration: 320, staggerMs: 40, maxItems: 6, once: true });
    // 首页标题区的站点统计：宽屏为右侧 2×2 指标网格，窄屏自动换行显示在标题下方。
    const homeStats = [
        {icon: User, label: '今日在线', value: siteMetrics?.todayVisitors ?? null, title: '今天访问过网站的独立浏览器数量，按匿名标识去重（北京时间）'},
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

    const subjectCount = customizedSubjects.length;
    const homeGridEntranceRef = useAnimeStaggerEntrance([subjectCount], { selector: '[data-qbank-page-vt]', y: 18, scale: 0.96, duration: 360, staggerMs: 38, maxItems: 12, ease: 'outQuart', once: true });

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

    return (
        <>
            <AppShell>
                <main className="flex-1">
                    {/* Hero：状态、标识、格言与站点统计，之后直接进入提醒与题库列表。 */}
                    <section data-home-hero className="relative">
                        {/* 向上延伸至统一导航占位，避免顶部出现换色横带。 */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[calc(-1*var(--qbank-nav-offset))] h-[342px] bg-[radial-gradient(56%_90%_at_16%_0%,rgb(37_99_235/0.10),transparent_70%)] dark:bg-[radial-gradient(56%_90%_at_16%_0%,rgb(59_130_246/0.16),transparent_70%)]"/>
                        <div className="app-container relative pb-0 pt-5 sm:pb-0 sm:pt-9">
                            <div className="app-rise flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between xl:gap-8">
                            <div className="relative z-50 flex min-w-0 flex-col items-start gap-3 sm:gap-4">

                                {currentUser ? (
                                    <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[0.8125rem] font-semibold text-blue-800 shadow-card dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                                        <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"/>
                                        👋 欢迎回来，{currentUser.username}
                                    </div>
                                ) : null}
                                <div style={{'--i': 1}} className="flex items-center gap-3 sm:gap-4">
                                    <Link ref={brandIconRef} to="/introduce" aria-label="Qbank 产品介绍" title="Qbank 产品介绍" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] sm:h-14 sm:w-14">
                                        <BookOpen size={26} className="sm:h-7 sm:w-7" aria-hidden="true"/>
                                    </Link>
                                    <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <Link to="/introduce" title="Qbank 产品介绍" className="rounded-lg text-[2rem] font-bold leading-[1.05] tracking-[-0.02em] text-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 sm:text-5xl dark:text-slate-50">HFUT 刷题系统</Link>
                                        <span title={`当前版本 v${CURRENT_APP_VERSION}`} className="rounded-md bg-slate-900/[.06] px-1.5 py-0.5 font-mono text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">v{CURRENT_APP_VERSION}</span>
                                    </h1>
                                </div>
                                <p data-home-motto style={{'--i': 2}} className="max-w-2xl text-[1.0625rem] font-medium leading-snug text-slate-700 sm:text-xl dark:text-slate-200">{motto}</p>
                                <PageNav floatingAfterAnchor leadActions={navLeadActions} navActions={{
                                    ...navActions,
                                    refresh: handleRefresh,
                                    refreshing,
                                    openApiSettings: element => openModalFrom(element, setShowApiSettingsModal, apiSettingsModal, setApiSettingsModalModule),
                                }} />

                                {/* 宽屏的统计信息为右侧 2×2 卡片，窄屏铺满为 2×2 / 4 列卡片。 */}
                                <div ref={heroStatsMobileRef} style={{'--i': 4}} className="stats-line grid w-full grid-cols-2 gap-2 sm:grid-cols-4 xl:hidden">
                                    {homeStats.map(({icon:Icon,label,value,title})=>(
                                        <div key={label} title={title} className="flex flex-col justify-between gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 shadow-card dark:border-slate-800 dark:bg-slate-900/95">
                                            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                                <Icon size={13} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400"/>
                                                <span className="truncate">{label}</span>
                                            </span>
                                            <strong className="whitespace-nowrap text-base font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-slate-50"><AnimatedMetricValue value={value}/></strong>
                                        </div>
                                    ))}
                                    <a href="#/report" title="查看每日学习时长" className="qb-press qbank-card-lift group flex flex-col justify-between gap-1.5 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 shadow-card outline-none hover:border-blue-300 hover:bg-blue-50/40 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-800 dark:bg-slate-900/95 dark:hover:border-blue-800 dark:hover:bg-blue-950/30">
                                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 group-hover:text-blue-700 dark:text-slate-400 dark:group-hover:text-blue-300">
                                            <Clock size={13} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400"/>
                                            <span className="truncate">今日学习</span>
                                            <ChevronRight size={13} aria-hidden="true" className="ml-auto shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400"/>
                                        </span>
                                        <strong className="whitespace-nowrap text-base font-bold leading-none tracking-tight tabular-nums text-slate-900 group-hover:text-blue-700 dark:text-slate-50 dark:group-hover:text-blue-200">{formatStudyTime(todayStudyTime)}</strong>
                                    </a>
                                </div>
                            </div>
                            {/* 宽屏：统计信息以 2×2 指标卡片排列在标题右侧，并与左侧底部对齐 */}
                            <div ref={heroStatsDesktopRef} data-home-stats-grid style={{'--i': 4}} className="hidden shrink-0 gap-2.5 xl:grid xl:w-[356px] xl:grid-cols-2">
                                {homeStats.map(({icon:Icon,label,value,title})=>(
                                    <div key={label} title={title} className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-3 shadow-card dark:border-slate-800 dark:bg-slate-900/95">
                                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                            <Icon size={14} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400"/>
                                            <span className="truncate">{label}</span>
                                        </span>
                                        <strong className="whitespace-nowrap text-[1.1875rem] font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-slate-50"><AnimatedMetricValue value={value}/></strong>
                                    </div>
                                ))}
                                <a href="#/report" title="查看每日学习时长" className="qb-press qbank-card-lift group flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3.5 py-3 shadow-card outline-none hover:border-blue-300 hover:bg-blue-50/40 focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:border-slate-800 dark:bg-slate-900/95 dark:hover:border-blue-800 dark:hover:bg-blue-950/30">
                                    <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 group-hover:text-blue-700 dark:text-slate-400 dark:group-hover:text-blue-300">
                                        <Clock size={14} aria-hidden="true" className="shrink-0 text-blue-600 dark:text-blue-400"/>
                                        <span className="truncate">今日学习</span>
                                        <ChevronRight size={13} aria-hidden="true" className="ml-auto shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400"/>
                                    </span>
                                    <strong className="whitespace-nowrap text-[1.1875rem] font-bold leading-none tracking-tight tabular-nums text-slate-900 group-hover:text-blue-700 dark:text-slate-50 dark:group-hover:text-blue-200">{formatStudyTime(todayStudyTime)}</strong>
                                </a>
                            </div>
                            </div>
                        </div>
                    </section>

                    {/* 提醒与通知：考前提醒改为进入页面时的弹窗，这里只放其余通知。 */}
                    <div className="app-container mt-3 flex flex-col gap-3 sm:mt-4 xl:flex-row xl:items-stretch">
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
                    <section className="app-container pb-10 pt-3 sm:pt-4">
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:flex lg:flex-wrap lg:items-center lg:justify-end">
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" onClick={openSquare} data-bank-square-trigger="true" data-qbank-page-vt style={{ viewTransitionName: 'card-bank-square' }} title="浏览公开题库、私有题库与投稿管理">
                                <LibraryBig size={16} aria-hidden="true"/>题库广场
                            </Button>
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" aria-pressed={isEditingOrder} onClick={() => setIsEditingOrder(value => !value)}>
                                <PencilLine size={16} aria-hidden="true"/>{isEditingOrder ? '完成整理' : '整理排序'}
                            </Button>
                            {isEditingOrder && <Button size="md" variant="secondary" className="w-full lg:w-auto" onClick={handleResetCustomization}>恢复默认</Button>}
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" title="支持 JSON 或 Excel 格式，纯离线安全使用" onClick={(e) => openModalFrom(e.currentTarget, setShowUploadModal, uploadModal, setUploadModalModule)}>
                                <UploadCloud size={16} aria-hidden="true"/>上传题库
                            </Button>
                            <Button size="md" variant="secondary" className="w-full lg:w-auto" title="独立页面填写 API 与资料，支持提示词复制和直连生成" onClick={(e) => openModalFrom(e.currentTarget, setShowAiModal, aiModal, setAiModalModule)}>
                                <Wand2 size={16} aria-hidden="true"/>AI 出题
                            </Button>
                        </div>

                        <div ref={homeGridEntranceRef} data-home-grid className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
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
                                            <button type="button" onClick={event => openModalFrom(event.currentTarget, setShowUploadModal, uploadModal, setUploadModalModule)}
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
                                const progressTotal = Number(subject.progressTotalCount ?? subject.totalCount ?? 0) || 0;
                                const Icon = isCustom ? GraduationCap : (isInnovation ? Brain : BookOpen);
                                const disabledForGuest = isGuest && !isCustom;
                                return (
                                    <div
                                        key={subject.id}
                                        data-qbank-page-vt
                                        style={{ viewTransitionName: `card-${subject.id}` }}
                                        role="button"
                                        tabIndex={0}
                                        aria-disabled={disabledForGuest || undefined}
                                        onClick={async (e) => {
                                            if (isEditingOrder) return;
                                            if (disabledForGuest) {
                                                guestModalTransition.open(e.currentTarget, () => setGuestPrompt(subject.name));
                                                return;
                                            }
                                            setSelectedSubject(subject.id);
                                        }}
                                        onKeyDown={(e) => {
                                            if (!isEditingOrder && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                                e.preventDefault();
                                                if (disabledForGuest) {
                                                    guestModalTransition.open(e.currentTarget, () => setGuestPrompt(subject.name));
                                                    return;
                                                }
                                                setSelectedSubject(subject.id);
                                            }
                                        }}
                                        className={cn(cardClass, 'qbank-card-lift', disabledForGuest
                                            ? 'border-slate-200/70 opacity-60'
                                            : 'cursor-pointer hover:border-blue-300 hover:shadow-pop dark:hover:border-blue-900/70')}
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
                                                <button type="button" onClick={e => { e.stopPropagation(); navigateStudyPage(navigate, '/square?subject=' + encodeURIComponent(subject.id)); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-blue-950/50 dark:hover:text-blue-300" title="贡献至题库广场" aria-label={'贡献题库：' + subject.name}>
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
                                            <h2 className="text-[1.0625rem] font-semibold leading-6 text-slate-950 dark:text-slate-50">{subject.shortName || subject.name}</h2>
                                            <p className="mt-1 text-[0.8125rem] leading-5 text-slate-600 dark:text-slate-400">
                                                {isCustom
                                                    ? '用户自定义本地上传题库，纯离线安全刷题'
                                                    : (subject.description || '涵盖课程核心题库内容')}
                                            </p>
                                            {/* 学习进度：绿色表示已掌握，蓝色表示已刷未掌握，灰色表示未刷 */}
                                            <div className="mt-3 space-y-2 select-none">
                                                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.6875rem] sm:text-xs">
                                                    <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"/>
                                                        <span>刷题</span>
                                                        <span translate="no" className="notranslate font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                                                            <AnimatedProgressText count={subject.brushedCount || 0} total={progressTotal} emptyPrefix="已刷"/>
                                                        </span>
                                                    </span>
                                                    <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400"/>
                                                        <span>掌握</span>
                                                        <span translate="no" className="notranslate font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                                            <AnimatedProgressText count={subject.masteredCount || 0} total={progressTotal} emptyPrefix="已掌握"/>
                                                        </span>
                                                    </span>
                                                </div>
                                                {progressTotal > 0 && (
                                                    <div
                                                        className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700"
                                                        role="img"
                                                        aria-label={`刷题进度 ${subject.brushedCount || 0}/${progressTotal}，掌握进度 ${subject.masteredCount || 0}/${progressTotal}`}
                                                    >
                                                        {(() => {
                                                            const masteredPercent = Math.min(100, Math.max(0, ((subject.masteredCount || 0) / progressTotal) * 100));
                                                            const brushedPercent = Math.min(100, Math.max(masteredPercent, ((subject.brushedCount || 0) / progressTotal) * 100));
                                                            return (
                                                                <>
                                                                    {/* 蓝色先铺出完整刷题范围，绿色覆盖其上的已掌握范围，避免两段拼接产生缝隙。 */}
                                                                    <AnimatedProgressBar
                                                                        percent={brushedPercent}
                                                                        className="absolute inset-y-0 left-0 rounded-full bg-blue-500/90 transition-[width] duration-500 dark:bg-blue-400/90"
                                                                        title={`已刷 ${subject.brushedCount || 0} 题`}
                                                                    />
                                                                    <AnimatedProgressBar
                                                                        percent={masteredPercent}
                                                                        className="absolute inset-y-0 left-0 z-10 rounded-full bg-emerald-400 transition-[width] duration-500 dark:bg-emerald-400"
                                                                        title={`已掌握 ${subject.masteredCount || 0} 题`}
                                                                    />
                                                                </>
                                                            );
                                                        })()}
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


                        </div>
                    </section>
                </main>
            </AppShell>
            <ExamUpdateReminder announcement={activeModalAnnouncement} open={Boolean(activeModalAnnouncement)} onClose={closeActiveModalAnnouncement}/>


                    
            {/* 未登录时点击内置题库的提示：直接引导登录，不常驻在页面上。 */}
            {guestPrompt && (
                <div style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4 dark:bg-black/70" onClick={() => guestModalTransition.close(() => setGuestPrompt(null))}>
                    <div role="dialog" aria-modal="true" aria-labelledby="guest-prompt-title" onClick={event => event.stopPropagation()}
                        style={{ viewTransitionName: 'modal' }}
                        className="qbank-modal-panel flex w-full max-w-md flex-col rounded-t-card border border-slate-200/90 bg-white p-5 pb-[max(1.25rem,var(--qbank-safe-bottom))] shadow-pop sm:rounded-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300"><LogIn size={22} aria-hidden="true"/></span>
                            <h2 id="guest-prompt-title" className="min-w-0 flex-1 pt-1.5 text-[1.0625rem] font-semibold leading-6 text-slate-950 dark:text-slate-50">登录后即可开始「{guestPrompt}」</h2>
                        </div>
                        <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">未登录时只能使用自己上传的本地题库。登录后可以使用全部内置题库，学习记录也会随账号同步。</p>
                        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <Button variant="ghost" onClick={() => guestModalTransition.close(() => setGuestPrompt(null))}>再看看</Button>
                            <Button variant="primary" onClick={e => { setGuestPrompt(null); onRequireLogin(e); }}>
                                <LogIn size={16} aria-hidden="true"/>去登录
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {(showUploadModal || fromExtensionImport) && (CustomUploadModal ? (
                <div className="contents" data-qbank-swap-instant={uploadModalLoader.fromLoading ? 'true' : undefined}>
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
                </div>
            ) : (
                <LazyModalLoading
                    title="导入自定义题库"
                    size="4xl"
                    error={uploadModalLoader.error}
                    onRetry={uploadModalLoader.retry}
                    onClose={() => (fromExtensionImport ? closeExtensionImport() : closeModalTo(() => setShowUploadModal(false)))}
                />
            ))}
            {showAiModal && (AIQuestionModal ? (
                <div className="contents" data-qbank-swap-instant={aiModalLoader.fromLoading ? 'true' : undefined}>
                    <Suspense fallback={null}>
                        <AIQuestionModal
                            show={showAiModal}
                            existingCategories={categories}
                            onClose={() => closeModalTo(() => setShowAiModal(false))}
                            onUploadComplete={async (newSubject, bankData) => {
                                const updated = [...customSubjects, newSubject];
                                await safeSet(getBankCacheKey(newSubject.id), bankData);
                                await safeSet('custom_subjects_list', updated);
                                setCustomSubjects(updated);
                                runLocalTransition(() => {
                                    setShowAiModal(false);
                                    setSelectedSubject(newSubject.id);
                                });
                            }}
                        />
                    </Suspense>
                </div>
            ) : (
                <LazyModalLoading
                    title="AI 智能出题"
                    size="4xl"
                    error={aiModalLoader.error}
                    onRetry={aiModalLoader.retry}
                    onClose={() => closeModalTo(() => setShowAiModal(false))}
                />
            ))}
            {showApiSettingsModal && (ApiSettingsModal ? (
                <div className="contents" data-qbank-swap-instant={apiSettingsModalLoader.fromLoading ? 'true' : undefined}>
                    <Suspense fallback={null}>
                        <ApiSettingsModal
                            show={showApiSettingsModal}
                            onClose={() => closeModalTo(() => setShowApiSettingsModal(false))}
                        />
                    </Suspense>
                </div>
            ) : (
                <LazyModalLoading
                    title="API 设置"
                    size="lg"
                    error={apiSettingsModalLoader.error}
                    onRetry={apiSettingsModalLoader.retry}
                    onClose={() => closeModalTo(() => setShowApiSettingsModal(false))}
                />
            ))}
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
