import {CorrectionAdoptionNotice} from './components/CorrectionAdoptionNotice.jsx';
import {ExamUpdateReminder} from './components/ExamUpdateReminder.jsx';
import {PrivacyLinks} from './components/PrivacyLinks.jsx';
import {FullscreenButton} from './components/FullscreenButton';
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { clearCustomExtensionDraft } from './utils/extensionCustomImport.js';
import { BankSquare } from './components/BankSquare.jsx';
import { isMyBank, readBankChoices, writeBankChoice } from './utils/myBanks.js';
import { BookOpen, Brain, LibraryBig, MinusCircle, ChevronLeft, ChevronRight, DownloadCloud, FileDown, FileUp, Github, GraduationCap, Info, Loader2, Settings, Trash2, UploadCloud, User, Users, Eye, Wand2, Star, X, RefreshCw, Database, ChevronDown, PencilLine, LogOut, LogIn } from 'lucide-react';
import mottos from './data/mottos.json';
import { formatDate } from './utils/date';
import {displayOnlineCount,displayMetricCount} from './utils/siteMetrics';
import {CURRENT_APP_VERSION} from './config/quizConfig';
import {useStudyTimeSummary} from './utils/studyTime';
import {formatStudyTime,localDateKey} from './utils/studyTimeIntervals.js';

const CustomUploadModal = lazy(() => import('./CustomUploadModal.jsx'));
const AIQuestionModal = lazy(() => import('./AIQuestionModal.jsx'));
const ApiSettingsModal = lazy(() => import('./ApiSettingsModal.jsx'));
const homeMenuItem = 'w-full min-w-0 flex items-center gap-2 px-3 py-3 rounded-xl text-left text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-blue-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

function formatMetricsFetchedAt(value) {
    const timestamp = Number(value);
    if (!Number.isFinite(timestamp) || timestamp <= 0) return '时间未知';
    return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(new Date(timestamp));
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
    const openModalFrom = (buttonEl, setter) => {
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

    if (inSquare) return <BankSquare subjects={allSubjects.filter(s => !s.isCustom)} choices={bankChoices} isGuest={isGuest} onChange={changeBank} onBack={closeSquare} onRequireLogin={onRequireLogin} currentUser={currentUser} customSubjects={customSubjects} initialContribution={initialContribution} extensionContribution={params.get('contribute')==='extension'} />;

    return (
        <div className="min-h-screen w-full overflow-x-hidden flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8 bg-transparent">
            {/* 手机端右上角全屏按钮 */}
            <FullscreenButton className="fixed top-3 right-3 z-50 p-2.5 bg-white/80 backdrop-blur text-slate-600 rounded-full shadow-md border border-slate-200 sm:hidden dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300" size={18} />
            <div className="w-full max-w-2xl md:max-w-4xl lg:max-w-6xl xl:max-w-7xl">
                <div className="text-center mb-8 md:mb-14 flex flex-col items-center">
                    {currentUser && (
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-blue-50 border border-blue-100 rounded-full text-xs font-bold text-blue-700 mb-4 shadow-sm animate-fade-in shrink-0 dark:bg-blue-950/40 dark:border-blue-900/60 dark:text-blue-400">
                            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                            👋 欢迎回来，{currentUser.username}
                        </div>
                    )}
                    {!currentUser && (
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-bold text-amber-700 mb-4 shadow-sm animate-fade-in shrink-0 dark:bg-amber-950/30 dark:border-amber-900/60 dark:text-amber-400">
                            未登录：仅可使用自定义本地题库
                            <button
                                onClick={onRequireLogin}
                                className="ml-1 px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/40 dark:hover:bg-amber-900/60 dark:text-amber-300"
                            >
                                去登录
                            </button>
                        </div>
                    )}
                    <div className="flex flex-wrap justify-center items-center gap-2 mb-4 animate-fade-in text-xs font-semibold tabular-nums">
                        {[
                            {icon:User,label:'在线',value:displayOnlineCount(onlineCount??siteMetrics?.onlineCount),stale:!!siteMetrics?.cached&&siteMetrics?.onlineCount!=null,title:'最近3分钟有活动的登录账号（显示下限为1）'},
                            {icon:Eye,label:'累计浏览量',value:siteMetrics?.totalPageViews??null,stale:!!siteMetrics?.cached&&siteMetrics.totalPageViews!=null,title:'自统计功能上线以来的页面浏览次数，含游客'},
                            {icon:Users,label:'累计注册人数',value:siteMetrics?.registeredCount??null,stale:!!siteMetrics?.cached,title:'已完成邮箱验证的账号总数'},
                        ].map(({icon:Icon,label,value,title,stale})=>(
                            <span key={label} title={stale ? `${title}；上次成功获取于 ${formatMetricsFetchedAt(siteMetrics?.fetchedAt)}` : title} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-slate-600 shadow-sm dark:bg-slate-900/80 dark:border-slate-800 dark:text-slate-300">
                                <Icon size={13} aria-hidden="true" className="text-blue-500 dark:text-blue-400"/>
                                <span>{label}：</span><strong className="text-slate-800 dark:text-slate-100">{displayMetricCount(value)}</strong>{stale&&<span className="text-[10px] font-normal text-slate-400 dark:text-slate-500" title={`上次成功获取于 ${formatMetricsFetchedAt(siteMetrics?.fetchedAt)}`}>缓存 {formatMetricsFetchedAt(siteMetrics?.fetchedAt)}</span>}
                            </span>
                        ))}
                        <a href="/#/report" title="查看每日学习时长" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-slate-600 shadow-sm hover:text-blue-600 dark:bg-slate-900/80 dark:border-slate-800 dark:text-slate-300"><span aria-hidden="true">◷</span><span>今日学习：</span><strong className="text-slate-800 dark:text-slate-100">{formatStudyTime(todayStudyTime)}</strong></a>
                    </div>
                    <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center mb-3 md:mb-6 shadow-lg shadow-blue-500/30 text-white transform rotate-3 hover:rotate-12 transition-transform duration-300 dark:shadow-indigo-900/20">
                        <BookOpen size={24} className="sm:w-8 sm:h-8 md:w-10 md:h-10"/>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight dark:text-slate-100">HFUT 刷题系统</h1>
                        <span className="px-1.5 py-0.5 text-[11px] font-mono font-medium rounded-md bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 shrink-0" title={`当前版本 v${CURRENT_APP_VERSION}`}>
                            v{CURRENT_APP_VERSION}
                        </span>
                    </div>
                    <p className="text-slate-500 mt-2 font-semibold text-xs sm:text-sm md:text-base dark:text-slate-400">{motto}</p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">个人非官方开源学习工具，与合肥工业大学无隶属关系。</p>
                    <div className="mt-3"><PrivacyLinks /></div>
                    <ExamUpdateReminder className="mt-4 max-w-3xl" />
                    
                    <CorrectionAdoptionNotice key={String(currentUser?.id??'guest')} user={currentUser}/>
                    {showStarNotice && (
                        <div role="status" className="mt-4 w-full max-w-xl flex items-center gap-2.5 text-left rounded-xl border border-blue-100 bg-blue-50/80 px-3.5 py-2.5 text-sm text-slate-700 animate-fade-in dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-200">
                            <Star size={17} className="shrink-0 text-amber-500" aria-hidden="true"/>
                            <span className="flex-1 leading-relaxed text-xs sm:text-sm font-medium">觉得有用？欢迎来 <a href="https://github.com/Junpgle/HFUT-QuestionBank" target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 hover:underline dark:text-blue-400">GitHub Star</a>！</span>
                            <button type="button" onClick={onDismissStarNotice} aria-label="关闭 GitHub Star 通知" title="关闭通知" className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-blue-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-blue-900/50 dark:hover:text-slate-200"><X size={16} aria-hidden="true"/></button>
                        </div>
                    )}
                    
                    {/* 常用入口常驻，低频操作按用途收纳，窄屏无需堆叠多行。 */}
                    <div className="mt-6 w-full max-w-md relative z-30" onKeyDown={e => {
                        if (e.key === 'Escape' && toolbarMenu) {
                            const trigger = e.currentTarget.querySelector('[aria-expanded="true"]');
                            setToolbarMenu(null);
                            trigger?.focus();
                        }
                    }}>
                        <div className="flex justify-center gap-2 sm:gap-3 flex-wrap">
                            <button type="button" aria-expanded={toolbarMenu === 'data'} aria-controls={toolbarMenu === 'data' ? 'home-data-menu' : undefined}
                                onClick={() => toggleToolbarMenu('data')}
                                className={'px-3 sm:px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all '+(toolbarMenu==='data'?'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-900 dark:text-blue-400':'bg-white text-slate-600 border-slate-200 hover:text-blue-600 hover:border-blue-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300')}>
                                <Database size={15}/> 数据管理 <ChevronDown size={12} className={'transition-transform '+(toolbarMenu==='data'?'rotate-180':'')}/>
                            </button>
                            <button type="button" aria-expanded={toolbarMenu === 'settings'} aria-controls={toolbarMenu === 'settings' ? 'home-settings-menu' : undefined}
                                onClick={() => toggleToolbarMenu('settings')}
                                className={'px-3 sm:px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all '+(toolbarMenu==='settings'?'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/40 dark:border-blue-900 dark:text-blue-400':'bg-white text-slate-600 border-slate-200 hover:text-blue-600 hover:border-blue-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300')}>
                                <Settings size={15} className={refreshing?'animate-spin':''}/> 设置 <ChevronDown size={12} className={'transition-transform '+(toolbarMenu==='settings'?'rotate-180':'')}/>
                            </button>
                            <button type="button" aria-pressed={isEditingOrder} onClick={() => {setToolbarMenu(null);setIsEditingOrder(!isEditingOrder);}}
                                className={'px-3 sm:px-4 py-2.5 border rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition-all '+(isEditingOrder?'bg-orange-50 border-orange-200 text-orange-600 dark:bg-orange-950/20 dark:border-orange-900/40 dark:text-orange-400':'bg-white text-slate-600 border-slate-200 hover:text-blue-600 hover:border-blue-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300')}>
                                <PencilLine size={15}/> {isEditingOrder ? '完成整理' : '整理 & 排序'}
                            </button>
                            {isEditingOrder && <button type="button" onClick={handleResetCustomization} className="px-3 py-2.5 rounded-xl border border-red-100 bg-red-50 text-red-600 text-xs font-bold dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-400">恢复默认</button>}
                        </div>
                        {toolbarMenu === 'data' && (
                            <section id="home-data-menu" aria-label="数据管理" className="mt-3 grid grid-cols-2 gap-1 p-2 text-left rounded-2xl bg-white/95 border border-slate-200 shadow-lg animate-enter dark:bg-slate-900 dark:border-slate-800">
                                <button type="button" onClick={onManualSync} disabled={syncStatus === 'uploading' || !currentUser?.privacy?.cloudSync} className={homeMenuItem}>
                                    {syncStatus === 'uploading' ? <Loader2 size={16} className="animate-spin"/> : <UploadCloud size={16}/>}<span>云端备份</span>
                                </button>
                                <button type="button" onClick={onManualRestore} disabled={syncStatus === 'downloading' || !currentUser?.privacy?.cloudSync} className={homeMenuItem}>
                                    {syncStatus === 'downloading' ? <Loader2 size={16} className="animate-spin"/> : <DownloadCloud size={16}/>}<span>云端恢复</span>
                                </button>
                                <button type="button" onClick={onExport} className={homeMenuItem}><FileUp size={16}/><span>导出数据</span></button>
                                <button type="button" onClick={() => importInputRef.current?.click()} className={homeMenuItem}><FileDown size={16}/><span>导入数据</span></button>
                                <input ref={importInputRef} type="file" className="hidden" accept=".json" onChange={onImport}/>
                                {!currentUser?.privacy?.cloudSync && <p className="col-span-2 px-3 pb-1 text-[11px] text-slate-400 dark:text-slate-500">云端备份与恢复需启用云同步，本地导入导出不受影响。</p>}
                            </section>
                        )}
                        {toolbarMenu === 'settings' && (
                            <section id="home-settings-menu" aria-label="设置" className="mt-3 grid grid-cols-2 gap-1 p-2 text-left rounded-2xl bg-white/95 border border-slate-200 shadow-lg animate-enter dark:bg-slate-900 dark:border-slate-800">
                                <button type="button" onClick={e => openModalFrom(e.currentTarget,setShowApiSettingsModal)} className={homeMenuItem}><Settings size={16}/> API 设置</button>
                                <button type="button" onClick={() => setThemeMode(nextModeMap[themeMode])} className={homeMenuItem}>{labelMap[themeMode] || '🌗 切换主题'}</button>
                                <button type="button" onClick={handleRefresh} disabled={refreshing} aria-busy={refreshing} title="重新获取网站资源和内置题库，不删除学习记录" className={homeMenuItem}><RefreshCw size={16} className={refreshing?'animate-spin':''}/> {refreshing?'正在更新…':'强制刷新'}</button>
                                <FullscreenButton className={homeMenuItem} size={16} withLabel/>
                                <div className="col-span-2 border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                                    {currentUser ? (
                                        <button type="button" onClick={() => {if(window.confirm('确定要退出当前账号登录吗？')) onLogout();}} className={homeMenuItem+' !text-red-600 dark:!text-red-400'}><LogOut size={16}/> 退出登录</button>
                                    ) : (
                                        <button type="button" onClick={onRequireLogin} className={homeMenuItem}><LogIn size={16}/> 去登录</button>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>
                    {refreshError && <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">{refreshError}</p>}
                </div>

                {/* 🏷️ 首页题库分类页签导航栏 (高颜值微交互) */}
                <div className="flex justify-center items-center mb-8 md:mb-10 animate-fade-in relative z-20">
                    <div className="inline-flex p-1.5 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/80 rounded-2xl shadow-sm max-w-full overflow-x-auto no-scrollbar gap-1 sm:gap-2">
                        {categories.map(cat => {
                            const isActive = (categories.includes(activeCategory) ? activeCategory : '全部') === cat;
                            // 智能匹配美观的 Emoji 图标
                            let icon = '🌟';
                            if (cat === '公共课程') icon = '🚀';
                            else if (cat === '思想政治') icon = '📖';
                            else if (cat === '自建题库') icon = '📁';
                            else if (cat === '官方课程') icon = '📚';
                            
                            return (
                                <button
                                    key={cat}
                                    onClick={() => runLocalTransition(() => setActiveCategory(cat))}
                                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 transform outline-none shrink-0 ${
                                        isActive
                                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 scale-[1.03]'
                                            : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <span className="text-sm shrink-0">{icon}</span>
                                    <span>{cat}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                    {filteredSubjects.map(subject => {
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
                                className={`group relative overflow-hidden bg-white rounded-2xl sm:rounded-[2rem] p-5 sm:p-6 md:p-8 shadow-sm transition-all duration-300 border-2 text-left dark:bg-slate-900 dark:border-slate-800 dark:shadow-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                    disabledForGuest
                                        ? 'opacity-55 border-slate-200 dark:border-slate-800'
                                        : 'hover:shadow-xl border-slate-100 hover:border-blue-200 hover:-translate-y-1 dark:hover:border-blue-900/60 dark:hover:shadow-blue-900/5'
                                }`}
                            >
                                {!isCustom && !isEditingOrder && (
                                    <button type="button" onClick={e => { e.stopPropagation(); changeBank(subject.id, false); }}
                                        className="absolute top-4 right-4 sm:top-6 sm:right-6 p-1.5 sm:p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors z-20 dark:hover:bg-red-950/30"
                                        title="移出首页（保留学习记录）" aria-label={'移出首页：' + subject.name}>
                                        <MinusCircle size={16} />
                                    </button>
                                )}
                                {isCustom && currentUser && !isEditingOrder && <button type="button" onClick={e=>{e.stopPropagation();setInitialContribution(subject.id);navigateSquare(true);}} className="absolute top-4 right-12 sm:top-6 sm:right-14 p-1.5 sm:p-2 text-slate-400 hover:text-blue-600 rounded-full z-20" title="贡献至题库广场" aria-label={'贡献题库：'+subject.name}><UploadCloud size={16}/></button>}
                                {isCustom && (
                                    <button
                                        onClick={(e) => handleDeleteCustomSubject(e, subject.id)}
                                        className="absolute top-4 right-4 sm:top-6 sm:right-6 p-1.5 sm:p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors z-20 dark:hover:bg-red-950/30"
                                        title="删除该自定义学科"
                                    >
                                        <Trash2 size={14} className="sm:w-4 sm:h-4" />
                                    </button>
                                )}
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-12 -mt-12 opacity-50 group-hover:opacity-100 transition-opacity blur-2xl dark:bg-blue-950/20"/>
                                <div className="relative z-10">
                                    <div className={`w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 md:mb-5 ${isCustom ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400' : (isInnovation ? 'bg-blue-100 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400' : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400')}`}>
                                        {isCustom ? <span className="text-lg sm:text-xl md:text-2xl">{subject.icon}</span> : <Icon size={20} className="sm:w-6 sm:h-6 md:w-7 md:h-7"/>}
                                    </div>
                                    <h2 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 mb-1 sm:mb-2 dark:text-slate-100">{subject.shortName || subject.name}</h2>
                                    <p className="text-xs sm:text-sm text-slate-500 leading-relaxed dark:text-slate-400">
                                        {isCustom
                                            ? '用户自定义本地上传题库，纯离线安全刷题'
                                            : (subject.description || '涵盖课程核心题库内容')}
                                    </p>
                                    {/* 刷题进度 */}
                                    <div className="mt-4 space-y-1.5 select-none">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-semibold text-slate-400 dark:text-slate-500">刷题进度</span>
                                            <span className="font-bold text-slate-700 dark:text-slate-200">
                                                {subject.totalCount > 0 
                                                    ? `${subject.brushedCount || 0} / ${subject.totalCount} (${Math.min(100, Math.round(((subject.brushedCount || 0) / subject.totalCount) * 100))}%)` 
                                                    : `已刷 ${subject.brushedCount || 0} 题`}
                                            </span>
                                        </div>
                                        {subject.totalCount > 0 && (
                                            <div className="w-full h-1.5 bg-slate-100 rounded-full dark:bg-slate-800/60 overflow-hidden">
                                                <div 
                                                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 rounded-full transition-all duration-500 group-hover:brightness-110" 
                                                    style={{ width: `${Math.min(100, Math.round(((subject.brushedCount || 0) / subject.totalCount) * 100))}%` }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    {/* 掌握进度 */}
                                    <div className="mt-2.5 space-y-1.5 select-none">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-semibold text-slate-400 dark:text-slate-500">掌握进度</span>
                                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                                {subject.totalCount > 0
                                                    ? `${subject.masteredCount || 0} / ${subject.totalCount} (${Math.min(100, Math.round(((subject.masteredCount || 0) / subject.totalCount) * 100))}%)`
                                                    : `已掌握 ${subject.masteredCount || 0} 题`}
                                            </span>
                                        </div>
                                        {subject.totalCount > 0 && (
                                            <div className="w-full h-1.5 bg-slate-100 rounded-full dark:bg-slate-800/60 overflow-hidden">
                                                <div
                                                    className="h-full bg-gradient-to-r from-emerald-500 to-green-500 rounded-full transition-all duration-500 group-hover:brightness-110"
                                                    style={{ width: `${Math.min(100, Math.round(((subject.masteredCount || 0) / subject.totalCount) * 100))}%` }}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    {subject.lastBrushedTime && (
                                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 select-none">
                                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                            <span>最近刷题: {formatDate(subject.lastBrushedTime)}</span>
                                        </div>
                                    )}
                                </div>
                                {isEditingOrder && (
                                    <div className="absolute inset-0 bg-slate-950/40 dark:bg-slate-950/60 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center gap-3 transition-all animate-fade-in rounded-2xl sm:rounded-[2rem]">
                                        <div className="flex gap-2">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleMoveSubject(subject.id, 'left'); }}
                                                disabled={customizedSubjects.findIndex(s => s.id === subject.id) === 0}
                                                className="p-2 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 border-0 cursor-pointer flex items-center justify-center"
                                                title="前移"
                                            >
                                                <ChevronLeft size={18} />
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); openModalFrom(e.currentTarget, () => setEditingSubject(subject)); }}
                                                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 flex items-center gap-1 text-xs border-0 cursor-pointer"
                                                title="编辑分类和属性"
                                            >
                                                <Settings size={14} /> 编辑
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleMoveSubject(subject.id, 'right'); }}
                                                disabled={customizedSubjects.findIndex(s => s.id === subject.id) === customizedSubjects.length - 1}
                                                className="p-2 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 border-0 cursor-pointer flex items-center justify-center"
                                                title="后移"
                                            >
                                                <ChevronRight size={18} />
                                            </button>
                                        </div>
                                        <span className="text-[10px] text-white/95 font-semibold bg-slate-900/60 px-2.5 py-0.5 rounded-full select-none">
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
                        className="group relative overflow-hidden bg-white rounded-2xl sm:rounded-[2rem] p-5 sm:p-6 md:p-8 min-h-[160px] sm:min-h-[200px] md:min-h-[220px] shadow-sm transition-all duration-300 border-2 border-slate-100 hover:border-blue-200 hover:shadow-xl hover:-translate-y-1 text-left flex flex-col dark:bg-slate-900 dark:border-slate-800 dark:hover:border-blue-900/60 dark:hover:shadow-blue-900/5 dark:shadow-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-12 -mt-12 opacity-50 group-hover:opacity-100 transition-opacity blur-2xl dark:bg-blue-950/20 pointer-events-none"/>
                        <div className="relative flex-1 flex flex-col w-full">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 md:mb-5 bg-blue-100 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">
                                <LibraryBig size={20} className="sm:w-6 sm:h-6 md:w-7 md:h-7"/>
                            </div>
                            <h2 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 mb-1 sm:mb-2 dark:text-slate-100">题库广场</h2>
                            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed dark:text-slate-400">浏览全部内置题库，按课程分类或标签查找并添加需要学习的题库。</p>
                            <div className="mt-4 text-xs font-semibold text-slate-400 dark:text-slate-500">共 {allSubjects.filter(subject => !subject.isCustom).length} 个内置题库</div>
                            <div className="mt-auto pt-4">
                                <span className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/60 text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400">
                                    浏览全部题库 <ChevronRight size={16} className="transition-transform group-hover:translate-x-1"/>
                                </span>
                            </div>
                        </div>
                    </button>
                    
                    {/* 只有在“全部”或者“自建题库”分类下，才显示自定义本地上传及 AI 出题卡片，防止官方课程栏被无关卡片打乱 */}
                    {(!categories.includes(activeCategory) || activeCategory === '全部' || activeCategory === '自建题库') && (
                        <>
                            <button
                                onClick={(e) => openModalFrom(e.currentTarget, setShowUploadModal)}
                                className="group relative overflow-hidden bg-slate-50/50 border-2 border-dashed border-slate-300 rounded-2xl sm:rounded-[2rem] p-5 sm:p-6 md:p-8 hover:bg-white hover:border-blue-400 hover:shadow-lg transition-all duration-300 text-center flex flex-col items-center justify-center min-h-[160px] sm:min-h-[200px] md:min-h-[220px] hover:-translate-y-1 dark:bg-slate-950/20 dark:border-slate-800 dark:hover:bg-slate-900/30 dark:hover:border-blue-900"
                            >
                                <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors dark:bg-slate-900 dark:text-slate-400 dark:group-hover:bg-blue-950/40 dark:group-hover:text-blue-400">
                                    <UploadCloud size={20} className="sm:w-6 sm:h-6 md:w-7 md:h-7" />
                                </div>
                                <h2 className="text-sm sm:text-base md:text-lg font-bold text-slate-700 group-hover:text-slate-800 mb-1 dark:text-slate-300 dark:group-hover:text-slate-100">从本地上传自定义题库</h2>
                                <p className="text-xs text-slate-400 max-w-[180px] sm:max-w-[200px] leading-relaxed dark:text-slate-500">支持 JSON 或 Excel 格式，纯离线安全使用</p>
                            </button>
                            <button
                                onClick={(e) => openModalFrom(e.currentTarget, setShowAiModal)}
                                className="group relative overflow-hidden bg-violet-50/60 border-2 border-dashed border-violet-300 rounded-2xl sm:rounded-[2rem] p-5 sm:p-6 md:p-8 hover:bg-white hover:border-violet-500 hover:shadow-lg transition-all duration-300 text-center flex flex-col items-center justify-center min-h-[160px] sm:min-h-[200px] md:min-h-[220px] hover:-translate-y-1 dark:bg-violet-950/10 dark:border-violet-900/50 dark:hover:bg-slate-900/30"
                            >
                                <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 bg-violet-100 text-violet-600 group-hover:bg-violet-200 transition-colors dark:bg-violet-950/40 dark:text-violet-400">
                                    <Wand2 size={20} className="sm:w-6 sm:h-6 md:w-7 md:h-7" />
                                </div>
                                <h2 className="text-sm sm:text-base md:text-lg font-bold text-slate-700 group-hover:text-slate-800 mb-1 dark:text-slate-300 dark:group-hover:text-slate-100">AI 出题并导入题库</h2>
                                <p className="text-xs text-slate-400 max-w-[180px] sm:max-w-[200px] leading-relaxed dark:text-slate-500">独立页面填写 API 与资料，支持提示词复制和直连生成</p>
                            </button>
                        </>
                    )}
                </div>
                <div className="flex justify-center items-center gap-4 sm:gap-6 mt-10 text-xs text-slate-400 dark:text-slate-500">
                    <a href="/#/report" className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-400 transition-colors no-underline">
                        📈 数据报表
                    </a>
                    <span className="text-slate-300 dark:text-slate-700">|</span>
                    <a href="/#/introduce" className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors no-underline">
                        <Info size={13} /> 产品介绍
                    </a>
                    <span className="text-slate-300 dark:text-slate-700">|</span>
                    <a
                        href="https://github.com/Junpgle/HFUT---Innovation-and-Entrepreneurship-Question-Bank"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                        <Github size={13} /> GitHub
                    </a>
                </div>
            </div>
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
        </div>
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
            <div style={{ viewTransitionName: 'modal' }} className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/50 dark:border-slate-800/80 rounded-[2rem] p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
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
                                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase ml-1">常用:</span>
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
                            className="py-3 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-lg shadow-blue-500/20 transition-all border-0 cursor-pointer text-sm"
                        >
                            保存修改
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
