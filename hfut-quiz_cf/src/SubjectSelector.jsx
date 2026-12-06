import { CorrectionAdoptionNotice } from './components/CorrectionAdoptionNotice.jsx';
import { ExamUpdateReminder } from './components/ExamUpdateReminder.jsx';
import { FullscreenButton } from './components/FullscreenButton';
import { AppShell } from './components/layout/AppShell';
import { NavBar } from './components/layout/NavBar.jsx';
import { Banner } from './components/ui/Banner.jsx';
import { Button, IconButton, ThemeToggleButton } from './components/ui/Button.jsx';
import { Segmented } from './components/ui/Segmented.jsx';
import { ICON_BUTTON, cn } from './components/ui/styles.js';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { usePreloadedLazy } from './components/usePreloadedLazy.js';
import { clearCustomExtensionDraft } from './utils/extensionCustomImport.js';
import { BankSquare } from './components/BankSquare.jsx';
import { isMyBank, readBankChoices, writeBankChoice } from './utils/myBanks.js';
import { BookOpen, Brain, LibraryBig, MinusCircle, ChevronLeft, ChevronRight, DownloadCloud, FileDown, FileUp, GraduationCap, Loader2, Settings, Trash2, UploadCloud, User, Users, Eye, Wand2, Star, X, RefreshCw, Database, ChevronDown, PencilLine, LogOut, LogIn, Clock, KeyRound } from 'lucide-react';
import mottos from './data/mottos.json';
import { formatDate } from './utils/date';
import { displayOnlineCount, displayMetricCount } from './utils/siteMetrics';
import { CURRENT_APP_VERSION } from './config/quizConfig';
import { useStudyTimeSummary } from './utils/studyTime';
import { formatStudyTime, localDateKey } from './utils/studyTimeIntervals.js';

// 弹窗代码按需加载，页面挂载后空闲时预取；点击时若仍在加载，先等就绪再开始打开过渡。
const createPreloader = loader => {
    let pending = null;
    let ready = false;
    const load = () => pending ||= loader()
        .then(module => { ready = true; return module; })
        .catch(error => { pending = null; throw error; });
    load.isReady = () => ready;
    return load;
};
const loadUploadModal = createPreloader(() => import('./CustomUploadModal.jsx'));
const loadAiModal = createPreloader(() => import('./AIQuestionModal.jsx'));
const loadApiSettingsModal = createPreloader(() => import('./ApiSettingsModal.jsx'));
// 导航栏菜单项：整行可点，高度不小于 40px。
const homeMenuItem = 'qb-press flex min-h-10 w-full min-w-0 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-900/[.05] hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white dark:disabled:hover:bg-transparent dark:disabled:hover:text-slate-200 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-slate-500 dark:[&_svg]:text-slate-400';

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
    themeMode,
    setThemeMode,
    onManualSync,
    onManualRestore,
    onForceRefresh,
    onExport,
    onImport,
    syncStatus,
    onRequireLogin,
    onUnlockPrivateBank,
    onlineCount,
    siteMetrics,
    showStarNotice,
    onDismissStarNotice,
}) => {
    const isGuest = !currentUser;
    const {days:studyDays}=useStudyTimeSummary(currentUser);
    const todayStudyTime=studyDays[localDateKey()]?.total||0;
    const [toolbarMenu, setToolbarMenu] = useState(null);
    const importInputRef = useRef(null);
    const toggleToolbarMenu = (menu) => setToolbarMenu(previous => previous === menu ? null : menu);
    // 点击菜单与触发按钮之外的位置时收起菜单，符合常见的下拉习惯。
    useEffect(() => {
        if (!toolbarMenu) return undefined;
        const onPointerDown = (event) => {
            if (event.target.closest?.('[aria-controls^="home-"], [id^="home-"][id$="-menu"]')) return;
            setToolbarMenu(null);
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [toolbarMenu]);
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
    const inSquare = !fromExtensionImport && params.get('view') === 'bank-square';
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
    const squareCardRef = useRef(null);
    const squareHomeScrollRef = useRef(null);
    const squareTransitionRef = useRef(null);
    useLayoutEffect(() => {
        if (inSquare || squareHomeScrollRef.current === null) return;
        document.getElementById('root')?.scrollTo({top: squareHomeScrollRef.current, left: 0, behavior: 'instant'});
        // 添加/移除题库可能改变广场卡片的位置，返回时仍让目标卡片可见。
        squareCardRef.current?.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
        squareHomeScrollRef.current = null;
    }, [inSquare]);
    const navigateSquare = (opening) => {
        if (squareTransitionRef.current) return;
        if (opening) squareHomeScrollRef.current = document.getElementById('root')?.scrollTop ?? 0;
        const update = () => setParams(previous => {
            const next = new URLSearchParams(previous);
            if (opening) next.set('view', 'bank-square');
            else {next.delete('view');next.delete('contribute');}
            return next;
        }, {replace: !opening, flushSync: true});
        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            update();
            return;
        }
        // 与课程卡片进入二级首页采用同一共享元素变换机制。
        // Router 的 flushSync 选项确保新页面在新快照捕获之前已提交。
        const transition = document.startViewTransition(update);
        squareTransitionRef.current = transition;
        const clear = () => {
            if (squareTransitionRef.current === transition) squareTransitionRef.current = null;
        };
        transition.finished.then(clear, clear);
        transition.ready.catch(() => {});
    };
    const openSquare = () => {setInitialContribution('');navigateSquare(true);};
    const closeSquare = () => navigateSquare(false);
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
    // preload / isReady 对应按需加载的弹窗：先等代码就绪再开始过渡，否则新画面里还没有弹窗，它会在过渡中途突然出现。
    const openModalFrom = async (buttonEl, setter, preload, isReady = () => true) => {
        if (preload && !isReady()) {
            buttonEl.setAttribute('aria-busy', 'true');
            try {
                await preload();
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
    const CustomUploadModal = usePreloadedLazy(loadUploadModal);
    const AIQuestionModal = usePreloadedLazy(loadAiModal);
    const ApiSettingsModal = usePreloadedLazy(loadApiSettingsModal);
    const [activeCategory, setActiveCategory] = useState('全部');
    const [isEditingOrder, setIsEditingOrder] = useState(false);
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
            // 默认排序：最近刷过题的排最前（降序），未刷过的排后面并保持预设相对顺序
            list.sort((a, b) => {
                if (a.lastBrushedTime && b.lastBrushedTime) {
                    return new Date(b.lastBrushedTime) - new Date(a.lastBrushedTime);
                }
                if (a.lastBrushedTime) return -1;
                if (b.lastBrushedTime) return 1;
                return 0;
            });
        }
        return list;
    }, [allSubjects, overrides, sortOrder, bankChoices, isGuest]);

    // 2. 前移或后移题库排序 (与相邻节点位置对换)
    const handleMoveSubject = (id, direction) => {
        const currentIds = customizedSubjects.map(s => s.id);
        const idx = currentIds.indexOf(id);
        if (idx === -1) return;

        if (direction === 'left' && idx > 0) {
            const newIds = [...currentIds];
            const temp = newIds[idx];
            newIds[idx] = newIds[idx - 1];
            newIds[idx - 1] = temp;
            runLocalTransition(() => {
                setSortOrder(newIds);
            });
            localStorage.setItem('hf_subject_sort_order', JSON.stringify(newIds));
        } else if (direction === 'right' && idx < currentIds.length - 1) {
            const newIds = [...currentIds];
            const temp = newIds[idx];
            newIds[idx] = newIds[idx + 1];
            newIds[idx + 1] = temp;
            runLocalTransition(() => {
                setSortOrder(newIds);
            });
            localStorage.setItem('hf_subject_sort_order', JSON.stringify(newIds));
        }
    };

    // 3. 一键清空所有分类覆盖和排序历史，恢复到出厂默认状态
    const handleResetCustomization = () => {
        if (window.confirm('确定要重置所有学科的分类、名称和排序回默认状态吗？')) {
            runLocalTransition(() => {
                setOverrides({});
                setSortOrder([]);
                setIsEditingOrder(false);
                setActiveCategory('全部');
            });
            localStorage.removeItem('hf_subject_overrides');
            localStorage.removeItem('hf_subject_sort_order');
        }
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

    // 筛选当前分类下的学科列表，具备自适应防错能力（若当前选中分类已被重命名改写，则自动安全退回至“全部”显示）
    const filteredSubjects = useMemo(() => {
        const isPresent = categories.includes(activeCategory);
        const currentCat = isPresent ? activeCategory : '全部';
        if (currentCat === '全部') return customizedSubjects;
        return customizedSubjects.filter(s => s.category === currentCat);
    }, [customizedSubjects, activeCategory, categories]);

    const motto = useMemo(() => {
        const now = new Date();
        const seed = now.getHours() + now.getDate() * 24 + (now.getMonth() * 744);
        return mottos[seed % mottos.length];
    }, []);
    const nextModeMap = {
        'system': 'light',
        'light': 'dark',
        'dark': 'auto',
        'auto': 'system'
    };
    
    const labelMap = {
        'system': '🌗 跟随系统',
        'light': '☀️ 极简日间',
        'dark': '🌙 护眼夜间',
        'auto': '⏰ 自动切换'
    };

    if (inSquare) return <BankSquare subjects={allSubjects.filter(s => !s.isCustom)} choices={bankChoices} isGuest={isGuest} onChange={changeBank} onBack={closeSquare} onRequireLogin={onRequireLogin} onUnlockPrivateBank={onUnlockPrivateBank} currentUser={currentUser} customSubjects={customSubjects} initialContribution={initialContribution} extensionContribution={params.get('contribute')==='extension'} />;

    const currentCategory = categories.includes(activeCategory) ? activeCategory : '全部';
    // 导航栏右侧：数据管理始终是菜单（四个导入导出类操作）；其余设置项在宽屏直接排开，窄屏才收进「设置」菜单。同一时间只展开一个菜单。
    const menuTrigger = (open) => 'qb-press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3' + (open
        ? ' bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
        : ' text-slate-600 hover:bg-slate-900/[.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white');
    const menuPanel = 'app-menu absolute right-0 top-full z-[80] mt-2 w-60 rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-pop backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/95';
    // 首页四类卡片共用的卡片外观：统一圆角、发丝边框，按压有反馈，悬停不再抬升。
    const cardClass = 'qb-press group relative overflow-hidden rounded-card border bg-white p-4 text-left sm:p-5 shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800 dark:bg-slate-900';
    const cardTile = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl';
    const pillClass = 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-600 shadow-card dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300';

    return (
        <>
            <AppShell nav={
                <NavBar variant="root" fullscreen={false} actions={
                    <div className="flex items-center gap-0.5 sm:gap-1" onKeyDown={e => {
                        if (e.key === 'Escape' && toolbarMenu) {
                            const trigger = e.currentTarget.querySelector('[aria-expanded="true"]');
                            setToolbarMenu(null);
                            trigger?.focus();
                        }
                    }}>
                        <div className="relative">
                            <button type="button" aria-label="数据管理" aria-expanded={toolbarMenu === 'data'} aria-controls={toolbarMenu === 'data' ? 'home-data-menu' : undefined}
                                onClick={() => toggleToolbarMenu('data')} className={menuTrigger(toolbarMenu === 'data')}>
                                <Database size={16} aria-hidden="true"/><span className="hidden sm:inline">数据管理</span><ChevronDown size={14} aria-hidden="true" className={cn('hidden sm:block transition-transform', toolbarMenu === 'data' && 'rotate-180')}/>
                            </button>
                            {toolbarMenu === 'data' && (
                                <section id="home-data-menu" aria-label="数据管理" className={menuPanel}>
                                    <button type="button" onClick={onManualSync} disabled={syncStatus === 'uploading' || !currentUser?.privacy?.cloudSync} className={homeMenuItem}>
                                        {syncStatus === 'uploading' ? <Loader2 size={16} className="animate-spin" aria-hidden="true"/> : <UploadCloud size={16} aria-hidden="true"/>}<span>云端备份</span>
                                    </button>
                                    <button type="button" onClick={onManualRestore} disabled={syncStatus === 'downloading' || !currentUser?.privacy?.cloudSync} className={homeMenuItem}>
                                        {syncStatus === 'downloading' ? <Loader2 size={16} className="animate-spin" aria-hidden="true"/> : <DownloadCloud size={16} aria-hidden="true"/>}<span>云端恢复</span>
                                    </button>
                                    <button type="button" onClick={onExport} className={homeMenuItem}><FileUp size={16} aria-hidden="true"/><span>导出数据</span></button>
                                    <button type="button" onClick={() => importInputRef.current?.click()} className={homeMenuItem}><FileDown size={16} aria-hidden="true"/><span>导入数据</span></button>
                                    <input ref={importInputRef} type="file" className="hidden" accept=".json" onChange={onImport}/>
                                    {!currentUser?.privacy?.cloudSync && <p className="px-3 pb-1.5 pt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">云端备份与恢复需启用云同步，本地导入导出不受影响。</p>}
                                </section>
                            )}
                        </div>
                        {/* 窄屏放不下，设置项才收进菜单；宽屏直接排在导航栏右侧。 */}
                        <div className="relative lg:hidden">
                            <button type="button" aria-label="设置" aria-expanded={toolbarMenu === 'settings'} aria-controls={toolbarMenu === 'settings' ? 'home-settings-menu' : undefined}
                                onClick={() => toggleToolbarMenu('settings')} className={menuTrigger(toolbarMenu === 'settings')}>
                                <Settings size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : undefined}/><span className="hidden sm:inline">设置</span><ChevronDown size={14} aria-hidden="true" className={cn('hidden sm:block transition-transform', toolbarMenu === 'settings' && 'rotate-180')}/>
                            </button>
                            {toolbarMenu === 'settings' && (
                                <section id="home-settings-menu" aria-label="设置" className={menuPanel}>
                                    <button type="button" onClick={e => openModalFrom(e.currentTarget, setShowApiSettingsModal, loadApiSettingsModal)} className={homeMenuItem}><Settings size={16} aria-hidden="true"/><span>API 设置</span></button>
                                    <button type="button" onClick={() => setThemeMode(nextModeMap[themeMode])} className={homeMenuItem}>{labelMap[themeMode] || '🌗 切换主题'}</button>
                                    <button type="button" onClick={handleRefresh} disabled={refreshing} aria-busy={refreshing} title="重新获取网站资源和内置题库，不删除学习记录" className={homeMenuItem}><RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : undefined}/><span>{refreshing ? '正在更新…' : '强制刷新'}</span></button>
                                    <FullscreenButton className={homeMenuItem} size={16} withLabel/>
                                    <div className="col-span-2 my-1.5 border-t border-slate-100 dark:border-slate-800">
                                        {currentUser ? (
                                            <button type="button" onClick={() => {if(window.confirm('确定要退出当前账号登录吗？')) onLogout();}} className={homeMenuItem + ' !text-red-600 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-950/40'}><LogOut size={16} aria-hidden="true"/><span>退出登录</span></button>
                                        ) : (
                                            <button type="button" onClick={onRequireLogin} className={homeMenuItem}><LogIn size={16} aria-hidden="true"/><span>去登录</span></button>
                                        )}
                                    </div>
                                </section>
                            )}
                        </div>
                        <div className="hidden items-center gap-1 lg:flex">
                            <button type="button" onClick={e => openModalFrom(e.currentTarget, setShowApiSettingsModal, loadApiSettingsModal)} className={menuTrigger(false)} >
                                <KeyRound size={16} aria-hidden="true"/>API 设置
                            </button>
                            <ThemeToggleButton mode={themeMode} onChange={setThemeMode}/>
                            <button type="button" onClick={handleRefresh} disabled={refreshing} aria-busy={refreshing} title="强制刷新：重新获取网站资源和内置题库，不删除学习记录" className={menuTrigger(false)}>
                                <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : undefined}/>{refreshing ? '正在更新…' : '强制刷新'}
                            </button>
                            <FullscreenButton className={ICON_BUTTON} size={18}/>
                            {currentUser ? (
                                <Button variant="ghost" className="!text-red-600 hover:!bg-red-50 dark:!text-red-400 dark:hover:!bg-red-950/40" onClick={() => {if(window.confirm('确定要退出当前账号登录吗？')) onLogout();}}>
                                    <LogOut size={16} aria-hidden="true"/>退出登录
                                </Button>
                            ) : (
                                <Button variant="primary" size="sm" onClick={onRequireLogin}>
                                    <LogIn size={16} aria-hidden="true"/>去登录
                                </Button>
                            )}
                        </div>
                    </div>
                } />
            }>
                <main className="flex-1">
                    {/* Hero：状态、标识、格言与站点统计，之后直接进入提醒与题库列表。 */}
                    <section data-home-hero className="relative">
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(56%_90%_at_16%_0%,rgb(37_99_235/0.10),transparent_70%)] dark:bg-[radial-gradient(56%_90%_at_16%_0%,rgb(59_130_246/0.16),transparent_70%)]"/>
                        <div className="app-container relative pb-5 pt-5 sm:pb-7 sm:pt-9">
                            <div className="app-rise flex flex-col items-start gap-3 sm:gap-4">
                                {currentUser ? (
                                    <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[13px] font-semibold text-blue-800 shadow-card dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                                        <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400"/>
                                        👋 欢迎回来，{currentUser.username}
                                    </div>
                                ) : (
                                    <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-full border border-slate-200 bg-white py-1.5 pl-3.5 pr-1.5 text-[13px] font-semibold text-slate-700 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                                        <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amber-500"/>未登录：仅可使用自定义本地题库</span>
                                        {/* 宽屏的登录入口在导航栏右侧，这里不再重复一个按钮。 */}
                                        <Button variant="primary" size="sm" className="lg:hidden" onClick={onRequireLogin}>去登录</Button>
                                    </div>
                                )}
                                <div style={{'--i': 1}} className="flex items-center gap-3 sm:gap-4">
                                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] sm:h-14 sm:w-14">
                                        <BookOpen size={26} className="sm:h-7 sm:w-7" aria-hidden="true"/>
                                    </span>
                                    <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                        <span className="text-[2rem] font-bold leading-[1.05] tracking-[-0.02em] text-slate-950 sm:text-5xl dark:text-slate-50">HFUT 刷题系统</span>
                                        <span title={`当前版本 v${CURRENT_APP_VERSION}`} className="rounded-md bg-slate-900/[.06] px-1.5 py-0.5 font-mono text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">v{CURRENT_APP_VERSION}</span>
                                    </h1>
                                </div>
                                <p style={{'--i': 2}} className="max-w-2xl text-[17px] font-medium leading-snug text-slate-700 sm:text-xl dark:text-slate-200">{motto}</p>
                                <p style={{'--i': 3}} className="text-[13px] leading-5 text-slate-600 sm:text-sm dark:text-slate-400">个人非官方开源学习工具，与合肥工业大学无隶属关系。</p>
                                <div style={{'--i': 4}} className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 sm:mx-0 sm:w-full sm:flex-wrap sm:px-0">
                                    {[
                                        {icon:User,label:'在线',value:displayOnlineCount(onlineCount??siteMetrics?.onlineCount),title:'最近3分钟有活动的登录账号（显示下限为1）'},
                                        {icon:Eye,label:'累计浏览量',value:siteMetrics?.totalPageViews??null,title:'自统计功能上线以来的页面浏览次数，含游客'},
                                        {icon:Users,label:'累计注册人数',value:siteMetrics?.registeredCount??null,title:'已完成邮箱验证的账号总数'},
                                    ].map(({icon:Icon,label,value,title})=>(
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
                        </div>
                    </section>

                    {/* 提醒与通知：考前提醒全文保留，只收紧排版。 */}
                    <div className="app-container flex flex-col gap-3">
                        <ExamUpdateReminder/>
                        <CorrectionAdoptionNotice key={String(currentUser?.id??'guest')} user={currentUser}/>
                        {showStarNotice && (
                            <Banner role="status" tone="info" icon={Star}
                                actions={<IconButton label="关闭 GitHub Star 通知" onClick={onDismissStarNotice} className="-mr-2 -mt-1 h-9 w-9 text-slate-400 hover:bg-blue-50 hover:text-slate-700 dark:hover:bg-blue-900/50 dark:hover:text-slate-200 [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10"><X size={16} aria-hidden="true"/></IconButton>}>
                                <span className="block text-sm leading-6">觉得有用？欢迎来 <a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400">GitHub Star</a>！</span>
                            </Banner>
                        )}
                        {refreshError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{refreshError}</p>}
                    </div>

                    {/* 题库列表：分类页签在左，整理入口紧挨它作用的卡片。 */}
                    <section className="app-container pb-10 pt-4 sm:pt-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <Segmented scrollable className="flex-1 basis-52" label="题库分类" value={currentCategory}
                                options={categories.map(cat => ({value: cat, label: cat}))}
                                onChange={cat => runLocalTransition(() => setActiveCategory(cat))}/>
                            <div className="flex items-center gap-2">
                                <Button variant={isEditingOrder ? 'primary' : 'secondary'} aria-pressed={isEditingOrder} onClick={() => {setToolbarMenu(null);setIsEditingOrder(!isEditingOrder);}}>
                                    <PencilLine size={16} aria-hidden="true"/>{isEditingOrder ? '完成整理' : '整理 & 排序'}
                                </Button>
                                {isEditingOrder && <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300" onClick={handleResetCustomization}>恢复默认</Button>}
                            </div>
                        </div>

                        <div data-home-grid className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredSubjects.map(subject => {
                                const isCustom = subject.isCustom;
                                const isInnovation = subject.id === 'innovation';
                                const Icon = isCustom ? GraduationCap : (isInnovation ? Brain : BookOpen);
                                const disabledForGuest = isGuest && !isCustom;
                                const index = customizedSubjects.findIndex(s => s.id === subject.id);
                                return (
                                    <div
                                        key={subject.id}
                                        style={{ viewTransitionName: `card-${subject.id}` }}
                                        role="button"
                                        tabIndex={0}
                                        aria-disabled={disabledForGuest || undefined}
                                        onClick={async () => {
                                            if (disabledForGuest) {
                                                alert("未登录状态仅支持自定义本地题库。请先登录后使用在线题库。");
                                                return;
                                            }
                                            setSelectedSubject(subject.id);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                                e.preventDefault();
                                                if (disabledForGuest) {
                                                    alert("未登录状态仅支持自定义本地题库。请先登录后使用在线题库。");
                                                    return;
                                                }
                                                setSelectedSubject(subject.id);
                                            }
                                        }}
                                        className={cn(cardClass, disabledForGuest
                                            ? 'border-slate-200/70 opacity-60'
                                            : 'cursor-pointer hover:border-blue-300 hover:shadow-pop dark:hover:border-blue-900/70 dark:hover:shadow-none')}
                                    >
                                        {!isCustom && !isEditingOrder && (
                                            <button type="button" onClick={e => { e.stopPropagation(); changeBank(subject.id, false); }}
                                                className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                                title="移出首页（保留学习记录）" aria-label={'移出首页：' + subject.name}>
                                                <MinusCircle size={18}/>
                                            </button>
                                        )}
                                        {isCustom && currentUser && !isEditingOrder && <button type="button" onClick={e=>{e.stopPropagation();setInitialContribution(subject.id);navigateSquare(true);}} className="absolute right-14 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-blue-950/50 dark:hover:text-blue-300" title="贡献至题库广场" aria-label={'贡献题库：'+subject.name}><UploadCloud size={18}/></button>}
                                        {isCustom && (
                                            <button
                                                onClick={(e) => handleDeleteCustomSubject(e, subject.id)}
                                                className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-500 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                                title="删除该自定义学科"
                                                aria-label={'删除该自定义学科：' + subject.name}
                                            >
                                                <Trash2 size={18}/>
                                            </button>
                                        )}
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
                                            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-950/50 backdrop-blur-[2px] dark:bg-slate-950/65">
                                                <div className="flex items-center gap-2">
                                                    <IconButton label="前移" disabled={index === 0} onClick={e => { e.stopPropagation(); handleMoveSubject(subject.id, 'left'); }} className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-100 dark:text-slate-800 dark:hover:bg-white">
                                                        <ChevronLeft size={18} aria-hidden="true"/>
                                                    </IconButton>
                                                    <Button variant="primary" className="dark:bg-blue-600 dark:hover:bg-blue-500" onClick={e => { e.stopPropagation(); openModalFrom(e.currentTarget, () => setEditingSubject(subject)); }} title="编辑分类和属性">
                                                        <Settings size={16} aria-hidden="true"/> 编辑
                                                    </Button>
                                                    <IconButton label="后移" disabled={index === customizedSubjects.length - 1} onClick={e => { e.stopPropagation(); handleMoveSubject(subject.id, 'right'); }} className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-100 dark:text-slate-800 dark:hover:bg-white">
                                                        <ChevronRight size={18} aria-hidden="true"/>
                                                    </IconButton>
                                                </div>
                                                <span className="rounded-full bg-slate-900/70 px-3 py-1 text-xs font-semibold text-white select-none">
                                                    分类: {subject.category || '未归类'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            <button
                                type="button"
                                onClick={openSquare}
                                ref={squareCardRef}
                                style={{ viewTransitionName: 'card-bank-square' }}
                                className={cn(cardClass, 'flex min-h-[11rem] flex-col hover:border-blue-300 hover:shadow-pop dark:hover:border-blue-900/70 dark:hover:shadow-none')}
                            >
                                <div className="relative flex w-full flex-1 flex-col">
                                    <div className={cn(cardTile, 'mb-4 bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300')}>
                                        <LibraryBig size={24} aria-hidden="true"/>
                                    </div>
                                    <h2 className="text-[17px] font-semibold leading-6 text-slate-950 dark:text-slate-50">题库广场</h2>
                                    <p className="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-400">浏览全部内置题库，按课程分类或标签查找并添加需要学习的题库。</p>
                                    <div className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-400">共 {allSubjects.filter(subject => !subject.isCustom).length} 个内置题库</div>
                                    <div className="mt-auto pt-4">
                                        <span className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm font-bold text-blue-600 dark:border-slate-800 dark:text-blue-400">
                                            浏览全部题库 <ChevronRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1"/>
                                        </span>
                                    </div>
                                </div>
                            </button>

                            {/* 只有在“全部”或者“自建题库”分类下，才显示自定义本地上传及 AI 出题卡片，防止官方课程栏被无关卡片打乱 */}
                            {(!categories.includes(activeCategory) || activeCategory === '全部' || activeCategory === '自建题库') && (
                                <>
                                    <button
                                        onClick={(e) => openModalFrom(e.currentTarget, setShowUploadModal, loadUploadModal)}
                                        className="group relative flex min-h-[11rem] flex-col items-center justify-center rounded-card border-2 border-dashed border-slate-300 bg-white/60 p-5 text-center shadow-card transition-colors hover:border-blue-500 hover:bg-white dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-blue-500 dark:hover:bg-slate-900"
                                    >
                                        <div className={cn(cardTile, 'mb-3 bg-slate-100 text-slate-600 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-blue-500/15 dark:group-hover:text-blue-300')}>
                                            <UploadCloud size={24} aria-hidden="true" />
                                        </div>
                                        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">从本地上传自定义题库</h2>
                                        <p className="mt-1 max-w-[14rem] text-[13px] leading-5 text-slate-600 dark:text-slate-400">支持 JSON 或 Excel 格式，纯离线安全使用</p>
                                    </button>
                                    <button
                                        onClick={(e) => openModalFrom(e.currentTarget, setShowAiModal, loadAiModal)}
                                        className="group relative flex min-h-[11rem] flex-col items-center justify-center rounded-card border-2 border-dashed border-blue-200 bg-blue-50/50 p-5 text-center shadow-card transition-colors hover:border-blue-500 hover:bg-white dark:border-blue-900/70 dark:bg-blue-950/20 dark:hover:border-blue-500 dark:hover:bg-slate-900"
                                    >
                                        <div className={cn(cardTile, 'mb-3 bg-blue-100 text-blue-600 transition-colors group-hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:group-hover:bg-blue-500/25')}>
                                            <Wand2 size={24} aria-hidden="true" />
                                        </div>
                                        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">AI 出题并导入题库</h2>
                                        <p className="mt-1 max-w-[14rem] text-[13px] leading-5 text-slate-600 dark:text-slate-400">独立页面填写 API 与资料，支持提示词复制和直连生成</p>
                                    </button>
                                </>
                            )}
                        </div>
                    </section>
                </main>
            </AppShell>
            {(showUploadModal || fromExtensionImport) && (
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
            {showAiModal && (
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
            {showApiSettingsModal && (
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
