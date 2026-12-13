import {indexSubjectProgress} from './utils/subjectProgress.js';
import {writeJournalWithRecovery} from './utils/journalRecovery.js';
import {scheduleSessionSave} from './utils/sessionAutoSave.js';
import {readPrivatePractice,writePrivatePractice,clearPrivatePractice,restorePrivatePractice} from './utils/privatePracticeSession.js';
import {filterTrialProgress,readPrivateBankTrialProgress,writePrivateBankTrialProgress,emptyPrivateBankTrialProgress,mergeBoundTrialProgress} from './utils/privateBankTrialProgress.js';
import {makeBackup,parseBackup} from './learning/backup.js';
import {loadBankSupplements,completeSupplements,stripSupplementRows} from './utils/bankSupplements.js';
import {parseCommunityBank} from './utils/communityBanks.js';
import {createPrivateBankWorker} from './utils/privateBankWorkerClient.js';
import {clearPrivateBankOfflineRecord} from './utils/privateBankOfflineStorage.js';
import {normalizePrivateBankMetadata} from './utils/privateBanks.js';
import {getPrivateBankAnswerRevisionResets,migratePrivateBankProgressAliases} from './utils/privateBankQuestionIdentity.js';
import {privacyRedirect} from './utils/privacyNavigation.js';
import {lazy, useState, useEffect, useLayoutEffect, useRef, useMemo} from 'react';
import {flushSync} from 'react-dom';
import {api} from './api';
import {loadSiteMetrics,readSiteMetricsCache} from './utils/siteMetrics';
import {useStarNotice} from './utils/useStarNotice';
import localforage from 'localforage';
import {
    BookOpen, CheckCircle, Brain, Settings,
    ChevronRight, Layers,
    AlertTriangle, PieChart, BarChart3, Zap,
    Bookmark, Eye, TrendingUp, ThumbsUp, X, Star, RefreshCw, Trophy
} from 'lucide-react';
import {validateContent} from './contentFilter.js';
import {
    parseEnglishCultureJson,
    parseMaogaiJson,
    parseHgdmyMaogaiJson,
    parseExcelData,
    parseOldFormatData
} from './maogaiParser';
import {Markdown} from './components/Markdown';
import {LoadingProgress} from './components/LoadingProgress.jsx';
import {LoginScreen} from './components/LoginScreen';
import {QuestionDetailModal} from './components/QuestionDetailModal';
import {RankingPage} from './components/RankingPage';
import {SubjectSelector} from './SubjectSelector';
import {useQuestionScrollReset} from './utils/studyMotion';
import {StudyCompletion} from './components/StudyCompletion';
import {ResetConfirmModal} from './components/ResetConfirmModal';
import {UpdateNoticeModal} from './components/UpdateNoticeModal';
import {DashboardNavActions, DashboardMeta} from './components/DashboardNav';
import {NavDataMenu} from './components/layout/NavBar.jsx';
import {PageNav} from './components/layout/AppLayout.jsx';
import {BankSquare} from './components/BankSquare.jsx';
import {Link, useLocation, useNavigate, useSearchParams} from 'react-router-dom';
import {isMyBank, readBankChoices, writeBankChoice} from './utils/myBanks.js';
import {IconButton} from './components/ui/Button.jsx';
import {Segmented} from './components/ui/Segmented.jsx';
import {FIELD_LABEL, SELECT_CLASS, SEGMENT_TRACK, buttonClasses, cn, segmentedItem} from './components/ui/styles.js';
import {DashboardSearchPanel} from './components/DashboardSearchPanel';
import {QuestionCompare} from './components/QuestionCompare';
import {searchQuestionBank,wrongSelectionTexts,orderQuestionsBySimilarity} from './utils/questionSearch';
import {DashboardPage} from './components/DashboardPage';
import {DashboardMainContentShell} from './components/DashboardMainContentShell';
import {AnnouncementBanner} from './components/AnnouncementBanner.jsx';
import {CloudSyncNotice} from './components/CloudSyncNotice';
import {QuizSidebar} from './components/QuizSidebar';
import {QuizNavControls} from './components/QuizNavControls';
import {ignoreQuizShortcut,quizShortcutAction} from './utils/quizShortcuts';
import {QuizQuestionPanel} from './components/QuizQuestionPanel';
import {PrivateBankTrial} from './components/PrivateBankTrial.jsx';
import {PrivateBankInvitePrompt} from './components/PrivateBankInvitePrompt.jsx';
import {PrivateBankUnlockGate} from './components/PrivateBankUnlockGate.jsx';
import {recordPractice,loadLearning,subscribeLearning,removeLearningSubject,updateLearning,scheduleLearningSync,unionEvents,syncMatchedLearningEvents} from './learning/store';
import {mergeMatchedQuestionProgress,sameProgressSet,sameProgressRecord} from './utils/crossBankProgress.js';
import {clearPrivateSubjectSession,writeDraft,writeExclusions} from './learning/session.js';
import {useStudyTimeTracker,useStudyTimeSync} from './utils/studyTime';
import {QuizDiscussionPanel} from './components/QuizDiscussionPanel';
import {withInnovationReview} from './utils/innovationReview.js';
import {isInnovationBank, loadInnovationBank} from './utils/innovationBank.js';
import {AutoMasterNoticeToast} from './components/AutoMasterNoticeToast';
import {FeatureGuide,useFeatureGuide} from './components/FeatureGuide.jsx';
import {
    BANK_CACHE_VERSION,
    CURRENT_APP_VERSION,
    getBankCacheKey,
    getBankCacheVersionKey,
    LECTURES,
    LEADERBOARD_LIMIT,
    SUBJECTS
} from './config/quizConfig';
import {formatDate} from './utils/date';
import {safeGet, safeSet} from './utils/storage';
import {readStudySnapshot} from './utils/studyHydration.js';
import {FIELDS,normalizeProgress,makeJournal,observeJournal,acknowledgeOps,reconcileProgress,coalesceOps,diffProgress,applyOps,needsInitialProgressRead,parseProgressRead,hasCompleteProgress,validateProgressSync} from './utils/progressSync';
import {normalizeSet, getQuestionSubjectId} from './utils/questionId';
import {
    normalizeLastSession,
    shouldPersistSession,
    LAST_SESSION_KEY_PREFIX,
    loadSubjectLastSession,
    saveSubjectLastSession,
    removeSubjectLastSession,
    migrateLegacyLastSession,
    clearAllLastSessions
} from './utils/lastSession';
import {forceAppReload, isNewerVersion} from './utils/appUpdate';
import {parseFillAnswer, gradeFill} from './utils/fillAnswer';
import {withMemoryKeywords,enrichCustomBank,enrichCustomQuestion} from './utils/deriveMemoryKeywords.js';
import {parseCulturalRelicsJson, RELICS_SUBJECT_ID} from './utils/culturalRelics.js';
import {parseMicrofilmBank} from './utils/microfilmBank.js';
import {parseCourseQuizBank} from './utils/courseQuizBanks.js';
import {HANZI_CHANGES,HANZI_CHANGE_BY_ID,hanziSeen,migrateHanziHistory,migrateHanziNotes,canonicalHanziId,activeHanziId,hanziHistoryRevision} from './utils/hanziRevision.js';
import {parseSmartAcademyBank} from './utils/smartAcademyBanks.js';
import {mergePrivateAndSharedRanking} from './utils/rankingMerge.js';
import {
    getCachedThread,
    setCachedThread,
    setCachedThreadsBatch,
    invalidateReportBundleCache
} from './utils/threadCache';
import {
    loadMasterThreshold,
    saveMasterThreshold,
    normalizeCorrectStreaks,
    clampMasterThreshold,
    hasSeenAutoMasterNotice,
    markAutoMasterNoticeSeen,
    clearAutoMasterNoticeSeen,
    hasSeenAutoUnmasterNotice,
    markAutoUnmasterNoticeSeen,
    clearAutoUnmasterNoticeSeen,
    NON_MASTERY_QUESTION_IDS
} from './utils/mastery';
import {getSubjectById, getSubjectChapterOptions} from './utils/subjectAdapter';

const sanitizePrivateHistoryEntry=item=>{
    if(!item||typeof item!=='object'||!String(item.questionId||'').startsWith('PRV-'))return item;
    const safe={};
    for(const key of ['id','questionId','timestamp','action','isCorrect','source','objectiveCorrect'])if(item[key]!==undefined)safe[key]=item[key];
    if(typeof item.countMastered==='boolean')safe.countMastered=item.countMastered;
    const answerRevisionVersion=Number(item.answerRevisionVersion);
    if(Number.isSafeInteger(answerRevisionVersion)&&answerRevisionVersion>0)safe.answerRevisionVersion=answerRevisionVersion;
    return safe;
};

const privateSubjectCacheKey=userId=>'qbank_private_subjects_v1:'+Number(userId);
function readPrivateSubjectCache(userId){
    if(!Number.isSafeInteger(Number(userId))||Number(userId)<=0)return [];
    try{
        const raw=JSON.parse(localStorage.getItem(privateSubjectCacheKey(userId))||'[]');
        return Array.isArray(raw)?raw.map(normalizePrivateBankMetadata).filter(Boolean):[];
    }catch{return [];}
}
function writePrivateSubjectCache(userId,subjects){
    if(!Number.isSafeInteger(Number(userId))||Number(userId)<=0)return;
    try{localStorage.setItem(privateSubjectCacheKey(userId),JSON.stringify(Array.isArray(subjects)?subjects:[]));}catch{}
}
const privateBankOfflineTime=timestamp=>new Date(Number(timestamp)).toLocaleString(undefined,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});

const SHARED_XIGAI_PRIVATE_BANK_ID='dafd949c69664a0dbeb4ef50f6413f0b';
const SHARED_XIGAI_SOURCE_SUBJECT_ID='hgdmy-xigai';
const SHARED_XIGAI_SOURCE_LIMIT=100;
let sharedXigaiRankingQuestionsPromise=null;

async function loadSharedXigaiRankingQuestions(){
    if(!sharedXigaiRankingQuestionsPromise){
        sharedXigaiRankingQuestionsPromise=(async()=>{
            const subject=SUBJECTS.find(item=>item.id===SHARED_XIGAI_SOURCE_SUBJECT_ID);
            if(!subject?.file||!subject.smartAcademySlug)throw new Error('智慧马院习概题库配置不存在');
            const response=await fetch('/'+subject.file+'?revision='+BANK_CACHE_VERSION,{cache:'force-cache'});
            if(!response.ok)throw new Error('智慧马院习概题库读取失败：HTTP '+response.status);
            const parsed=parseSmartAcademyBank(await response.json(),subject);
            const questions=Object.values(parsed).flat();
            if(!questions.length)throw new Error('智慧马院习概题库解析结果为空');
            return questions;
        })().catch(error=>{
            sharedXigaiRankingQuestionsPromise=null;
            throw error;
        });
    }
    return sharedXigaiRankingQuestionsPromise;
}

const QUIZ_QUESTION_TYPES = Object.freeze([
    {value:'single',label:'单选'},
    {value:'multiple',label:'多选'},
    {value:'judgment',label:'判断'},
    {value:'fill',label:'填空'},
    {value:'big',label:'简答'},
]);
const QUIZ_QUESTION_TYPE_VALUES = QUIZ_QUESTION_TYPES.map(item=>item.value);
const normalizeQuizQuestionTypes = value => {
    if(Array.isArray(value))return QUIZ_QUESTION_TYPE_VALUES.filter(type=>value.includes(type));
    if(!value||value==='all')return [...QUIZ_QUESTION_TYPE_VALUES];
    return QUIZ_QUESTION_TYPE_VALUES.includes(value)?[value]:[...QUIZ_QUESTION_TYPE_VALUES];
};
const toggleQuizQuestionType = (value, currentValue) => {
    const current=normalizeQuizQuestionTypes(currentValue);
    if(value==='all')return current.length===QUIZ_QUESTION_TYPE_VALUES.length?[]:[...QUIZ_QUESTION_TYPE_VALUES];
    return current.includes(value)?current.filter(type=>type!==value):[...current,value];
};

const SmartLearning = lazy(() => import('./components/SmartLearning.jsx'));
const QuestionBankBrowse = lazy(() => import('./components/QuestionBankBrowse.jsx').then(m => ({default:m.QuestionBankBrowse})));
const PrivateQuestionBankBrowse = lazy(() => import('./components/PrivateQuestionBankBrowse.jsx').then(m => ({default:m.PrivateQuestionBankBrowse})));

function App({active=true}) {
    const {pathname, state: locationState, key: locationKey} = useLocation();
    const navigate = useNavigate();
    const [routeParams, setRouteParams] = useSearchParams();
    const inSquare = active && pathname === '/square';
    const [visitedSquare, setVisitedSquare] = useState(inSquare);
    if (inSquare && !visitedSquare) setVisitedSquare(true);
    const starNotice=useStarNotice();
    const initialUser = api.getCurrentUser();
    const [currentUser, setCurrentUser] = useState(initialUser);
    const [announcements, setAnnouncements] = useState([]);
    useEffect(() => {
        let active = true;
        const loadAnnouncements = () => api.getAnnouncements().then(result => {
            if (active) setAnnouncements(Array.isArray(result?.announcements) ? result.announcements : []);
        }).catch(error => {
            if (active) console.warn('公告读取失败，暂时隐藏动态公告', error?.message || error);
        });
        loadAnnouncements();
        window.addEventListener('focus', loadAnnouncements);
        return () => {
            active = false;
            window.removeEventListener('focus', loadAnnouncements);
        };
    }, []);
    // 账号页修改授权后更新常驻容器，避免继续沿用过时的云同步权限。
    useEffect(() => {
        const refreshUser = () => {
            const next = api.getCurrentUser();
            setCurrentUser(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        };
        refreshUser();
        window.addEventListener('app_user_changed', refreshUser);
        window.addEventListener('qbank:cloud-sync-ready', refreshUser);
        return () => {
            window.removeEventListener('app_user_changed', refreshUser);
            window.removeEventListener('qbank:cloud-sync-ready', refreshUser);
        };
    }, [pathname]);
    const wrongGuide=useFeatureGuide('wrong-notebook',currentUser?.id);
    const favoriteGuide=useFeatureGuide('favorite-notebook',currentUser?.id);
    const [showLoginScreen, setShowLoginScreen] = useState(() => routeParams.get('login') === '1' && !initialUser);
    useEffect(() => {
        if (!active || routeParams.get('login') !== '1') return;
        if (!currentUser) setShowLoginScreen(true);
        setRouteParams(previous => { const next = new URLSearchParams(previous); next.delete('login'); return next; }, {replace:true});
    }, [active, routeParams, currentUser, setRouteParams]);
    const previousStudyPath = useRef(pathname);
    useLayoutEffect(() => {
        if (previousStudyPath.current !== pathname) {
            previousStudyPath.current = pathname;
            setShowLoginScreen(active && !currentUser && routeParams.get('login') === '1');
            if (!active) { setUsername(''); setPassword(''); setAuthError(null); }
        }
    }, [pathname, active, currentUser, routeParams]);
    const importInputRef = useRef(null);
    const [bankChoiceState, setBankChoiceState] = useState(() => ({ owner: currentUser?.id, choices: readBankChoices(currentUser?.id) }));
    const bankChoices = bankChoiceState.owner === currentUser?.id ? bankChoiceState.choices : readBankChoices(currentUser?.id);
    const changeBank = (id, added) => {
        if (!currentUser) { setShowLoginScreen(true); return; }
        const next = writeBankChoice(bankChoices, id, added);
        try { localStorage.setItem('hf_my_banks_v1:' + currentUser.id, JSON.stringify(next)); } catch (error) { console.warn('题库列表保存失败', error); }
        setBankChoiceState({owner: currentUser.id, choices: next});
    };
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [authLoading, setAuthLoading] = useState(false);
    const [authError, setAuthError] = useState(null);

    // 学科选择
    const [history, setHistory] = useState([]);
    const [brushedIds, setBrushedIds] = useState(new Set());
    const [memorizedIds, setMemorizedIds] = useState(new Set());
    const [masteredIds, setMasteredIds] = useState(new Set());
    const [correctStreaks, setCorrectStreaks] = useState({});
    const [masterThreshold, setMasterThreshold] = useState(() => loadMasterThreshold());
    const [customThresholdInput, setCustomThresholdInput] = useState(() => String(loadMasterThreshold()));
    const [autoMasterNotice, setAutoMasterNotice] = useState(null);
    const [wrongIds, setWrongIds] = useState(new Set());
    const [favoriteIds, setFavoriteIds] = useState(new Set());
    const [customSubjectCounts, setCustomSubjectCounts] = useState({});
    const [customSubjects, setCustomSubjects] = useState([]);
    const [privateSubjects,setPrivateSubjects] = useState(()=>readPrivateSubjectCache(currentUser?.id));
    const [privateSubjectsOwner,setPrivateSubjectsOwner] = useState(()=>currentUser?.id||null);
    const [privateSubjectsLoaded,setPrivateSubjectsLoaded] = useState(()=>!currentUser?.id||readPrivateSubjectCache(currentUser?.id).length>0);
    useEffect(() => {
        let active=true;
        const userId=Number(currentUser?.id)||null;
        const cached=userId?readPrivateSubjectCache(userId):[];
        setPrivateSubjectsOwner(userId);
        setPrivateSubjects(cached);
        setPrivateSubjectsLoaded(!userId||cached.length>0);
        if(!userId){
            setPrivateSubjectsLoaded(true);
            return ()=>{active=false;};
        }
        api.getPrivateBanks().then(result=>{
            if(!active)return;
            if(!Array.isArray(result?.banks))throw new Error('私有题库授权列表响应无效');
            const banks=result.banks.map(normalizePrivateBankMetadata).filter(Boolean);
            const latestById=new Map(banks.map(bank=>[bank.bankId,bank]));
            for(const previous of cached){
                const latest=latestById.get(previous.bankId);
                if(!latest||Number(latest.version)!==Number(previous.version)){
                    clearPrivateBankOfflineRecord(userId,previous.bankId).catch(error=>console.warn('清理已失去授权或版本过期的私有题库离线副本失败',error));
                }
            }
            setPrivateSubjects(banks);
            setPrivateSubjectsLoaded(true);
        }).catch(error=>{
            if(!active)return;
            setPrivateSubjects(cached);
            setPrivateSubjectsLoaded(true);
            console.warn('私有题库授权列表读取失败，使用本机已缓存的题库目录',error.message);
        });
        return ()=>{active=false;};
    },[currentUser?.id]);
    useEffect(()=>{
        if(!currentUser?.id||String(privateSubjectsOwner)!==String(currentUser.id)||!privateSubjectsLoaded)return;
        writePrivateSubjectCache(currentUser.id,privateSubjects);
    },[currentUser?.id,privateSubjectsOwner,privateSubjects,privateSubjectsLoaded]);
    const addPrivateSubject=raw=>{
        if(raw?.deleted&&raw?.bankId){
            const bankId=String(raw.bankId),subjectId='private-'+bankId,prefix='PRV-'+bankId+'-Q';
            setPrivateSubjects(previous=>previous.filter(item=>item.bankId!==bankId));
            if(bankId===SHARED_XIGAI_PRIVATE_BANK_ID){
                setSharedXigaiProgressMap(null);
                localforage.removeItem('qbank_xigai_progress_map_v1:'+String(currentUser?.id)+':'+bankId).catch(()=>{});
            }
            setBrushedIds(previous=>new Set([...previous].filter(id=>!String(id).startsWith(prefix))));
            setMemorizedIds(previous=>new Set([...previous].filter(id=>!String(id).startsWith(prefix))));
            setMasteredIds(previous=>new Set([...previous].filter(id=>!String(id).startsWith(prefix))));
            setWrongIds(previous=>new Set([...previous].filter(id=>!String(id).startsWith(prefix))));
            setFavoriteIds(previous=>new Set([...previous].filter(id=>!String(id).startsWith(prefix))));
            setCorrectStreaks(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>!id.startsWith(prefix))));
            setHistory(previous=>previous.filter(item=>!String(item?.questionId||'').startsWith(prefix)));
            removeSubjectLastSession(subjectId).catch(()=>{});
            clearPrivatePractice(currentUser?.id,subjectId);
            clearPrivateSubjectSession(currentUser,subjectId);
            removeLearningSubject(currentUser,subjectId).catch(error=>console.warn('清理已删除私有题库的本地学习记录失败',error));
            if(currentUser?.id){
                const statsKey='app_attempt_outbox_v1:'+currentUser.id;
                localforage.getItem(statsKey).then(rows=>{
                    if(Array.isArray(rows))return localforage.setItem(statsKey,rows.filter(item=>!String(item?.questionId||'').startsWith(prefix)));
                }).catch(()=>{});
                writePrivateStats(currentUser.id).then(rows=>{
                    const discarded=rows.filter(item=>item.bankId===bankId).map(item=>item.attemptId);
                    return writePrivateStats(currentUser.id,[],discarded);
                }).then(rows=>{
                    privateStatsBuffer.current=rows.filter(item=>item.bankId!==bankId);
                }).catch(()=>{});
                privateStatsBuffer.current=privateStatsBuffer.current.filter(item=>item.bankId!==bankId);
            }
            try{localStorage.removeItem('app_ranking_cache_'+subjectId);}catch{}
            if(selectedSubject===subjectId){
                setSelectedSubject(null);setAllQuestionBank({});setBankStatus('idle');setCurrentMode('dashboard');
                setQuestions([]);setCurrentIndex(0);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});
            }
            return;
        }
        const subject=normalizePrivateBankMetadata(raw);
        if(!subject)return;
        setPrivateSubjects(previous=>{
            const existing=previous.find(item=>item.id===subject.id);
            const unchanged=existing&&
                ['bankId','name','shortName','category','description','icon','questionCount','version'].every(key=>existing[key]===subject[key])&&
                JSON.stringify(existing.lectures)===JSON.stringify(subject.lectures);
            if(unchanged)return previous;
            return [...previous.filter(item=>item.id!==subject.id),subject];
        });
    };
    const progressBySubject = useMemo(() => indexSubjectProgress({
        history, brushedIds, masteredIds, memorizedIds, favoriteIds, wrongIds
    }, NON_MASTERY_QUESTION_IDS), [history, brushedIds, masteredIds, memorizedIds, favoriteIds, wrongIds]);
    const allSubjects = useMemo(() => {
        const baseList = [...SUBJECTS, ...privateSubjects, ...customSubjects];
        return baseList.map(s => {
            const progress = progressBySubject.get(s.id);
            // 计算总题数
            let totalCount = 0;
            if (s.id === 'innovation') totalCount = 1575;
            else if (s.id === 'maogai') totalCount = 1084;
            else if (s.id === 'hgdmy-maogai') totalCount = 581;
            else if (s.id === 'english-culture') totalCount = 169;
            else if (s.id === RELICS_SUBJECT_ID) totalCount = 254;
            else {
                totalCount = s.questionCount || customSubjectCounts[s.id] || 0;
            }

            return {
                ...s,
                lastBrushedTime: progress?.lastBrushedTime ?? null,
                hasLearningRecord: progress?.hasLearningRecord ?? false,
                brushedCount: progress?.brushedCount ?? 0,
                masteredCount: progress?.masteredCount ?? 0,
                totalCount:totalCount+(s.supplementCount||0)
            };
        });
    }, [customSubjects, privateSubjects, progressBySubject, customSubjectCounts]);
    const squareSubjects = useMemo(() => allSubjects.filter(s => !s.isCustom), [allSubjects]);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showAiModal, setShowAiModal] = useState(false);
    const [showApiSettingsModal, setShowApiSettingsModal] = useState(false);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const lastSelectedSubjectRef = useRef(null);
    const [trialSubject,setTrialSubject]=useState(null);
    const [trialProgress,setTrialProgress]=useState(null);
    const [showTrialUnlock,setShowTrialUnlock]=useState(false);
    const [trialUnlockContext,setTrialUnlockContext]=useState(null);
    const trialCurrentQuestionIdRef=useRef(null);
    const activeTrialSubject=trialSubject?.id===selectedSubject?trialSubject:null;
    const trialUser=useMemo(()=>activeTrialSubject&&currentUser?{id:currentUser.id,privacy:{cloudSync:false,shareStats:false}}:null,[activeTrialSubject?.bankId,currentUser?.id]);
    const currentSubject = activeTrialSubject || getSubjectById(allSubjects, selectedSubject);
    // 私有题库的完整明文只由独立 Worker 持有；React 仅接收题目元数据与当前展示题。
    const [privateBankSummary,setPrivateBankSummary]=useState(null);
    const [privateBankProvider,setPrivateBankProvider]=useState(null);
    const [privateBankAccessMode,setPrivateBankAccessMode]=useState(null);
    const privateBankWorkerRef=useRef(null);
    const pendingTrialResumeRef=useRef(null);
    const [trialLearningResume,setTrialLearningResume]=useState(null);
    const selectedSubjectRef=useRef(selectedSubject);
    selectedSubjectRef.current=selectedSubject;
    const activePrivateBankSummary=selectedSubject?.startsWith('private-')&&privateBankSummary?.bankId===selectedSubject.slice(8)?privateBankSummary:null;
    const activePrivateBankProvider=selectedSubject?.startsWith('private-')&&privateBankProvider?.bankId===selectedSubject.slice(8)?privateBankProvider:null;
    const [sharedXigaiProgressMap,setSharedXigaiProgressMap]=useState(null);
    const sharedRankingMatchesRef=useRef({});
    // 题库状态
    const [allQuestionBank, setAllQuestionBank] = useState({});
    // 试用进度独立保存在本机，不进入账号级进度日志或云同步。
    const effectiveBrushedIds=useMemo(()=>activeTrialSubject?new Set(Object.keys(trialProgress?.answers||{})):brushedIds,[activeTrialSubject,trialProgress?.answers,brushedIds]);
    const effectiveWrongIds=useMemo(()=>activeTrialSubject?new Set(trialProgress?.wrong||[]):wrongIds,[activeTrialSubject,trialProgress?.wrong,wrongIds]);
    const effectiveMasteredIds=useMemo(()=>activeTrialSubject?new Set(trialProgress?.mastered||[]):masteredIds,[activeTrialSubject,trialProgress?.mastered,masteredIds]);
    const effectiveMemorizedIds=useMemo(()=>activeTrialSubject?new Set(trialProgress?.memorized||[]):memorizedIds,[activeTrialSubject,trialProgress?.memorized,memorizedIds]);
    const effectiveFavoriteIds=useMemo(()=>activeTrialSubject?new Set(trialProgress?.favorites||[]):favoriteIds,[activeTrialSubject,trialProgress?.favorites,favoriteIds]);
    const effectiveCorrectStreaks=activeTrialSubject?(trialProgress?.correctStreaks||{}):correctStreaks;
    const updateTrialProgress=mutate=>{
        setTrialProgress(previous=>{
            const next=typeof mutate==='function'?mutate(previous||emptyPrivateBankTrialProgress()):mutate;
            if(activeTrialSubject){
                writePrivateBankTrialProgress(activeTrialSubject.bankId,currentUser?.id,next);
                // Guest records are consumed only when a merged snapshot was successfully saved.
            }
            return next;
        });
    };
    const [bankStatus, setBankStatus] = useState('idle');
    const [bankProgress, setBankProgress] = useState("");
    const [bankPercent, setBankPercent] = useState(0);
    const [bankProgressIndeterminate, setBankProgressIndeterminate] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);
    // A mapping cache contains IDs only; private question text remains inside its Worker.
    useEffect(()=>{
        let cancelled=false;
        setSharedXigaiProgressMap(null);
        if(!currentUser?.id||!privateSubjectsLoaded)return ()=>{cancelled=true;};
        const metadata=privateSubjects.find(subject=>subject.bankId===SHARED_XIGAI_PRIVATE_BANK_ID);
        if(!metadata)return ()=>{cancelled=true;};
        const key='qbank_xigai_progress_map_v1:'+String(currentUser.id)+':'+SHARED_XIGAI_PRIVATE_BANK_ID;
        localforage.getItem(key).then(record=>{
            if(cancelled||!record||Number(record.version)!==Number(metadata.version)||Number(record.sourceRevision)!==Number(BANK_CACHE_VERSION)||!Array.isArray(record.pairs))return;
            const privatePattern=new RegExp('^PRV-'+SHARED_XIGAI_PRIVATE_BANK_ID+'-Q[1-9]\\d*
        if(privateSubjectsLoaded&&selectedSubject?.startsWith('private-')&&!privateSubjects.some(subject=>subject.id===selectedSubject)){
            setSelectedSubject(null);
            setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);trialCurrentQuestionIdRef.current=null;
            setAllQuestionBank({});
            setBankStatus('idle');
        }
    },[selectedSubject,privateSubjects,privateSubjectsLoaded]);
    // 私有题库旧版本曾写入 IndexedDB；升级后清理所有历史明文缓存。
    useEffect(()=>{
        localforage.keys().then(async keys=>{
            const removeKeys=keys.filter(key=>
                String(key).startsWith('hf_private_bank_v1_') ||
                String(key).startsWith(LAST_SESSION_KEY_PREFIX+'private-') || String(key).startsWith(LAST_SESSION_KEY_PREFIX+'trial-')
            );
            await Promise.all(removeKeys.map(key=>localforage.removeItem(key)));
            const statsKeys=keys.filter(key=>String(key).startsWith('app_attempt_outbox_v1:'));
            await Promise.all(statsKeys.map(async key=>{
                const rows=await localforage.getItem(key)||[];
                const safe=Array.isArray(rows)?rows.filter(item=>!String(item?.questionId||'').startsWith('PRV-')):[];
                if(safe.length!==rows.length)await localforage.setItem(key,safe);
            }));
        }).catch(error=>{
            console.warn('清理旧版私有题库缓存、答题会话或统计记录失败',error);
        });
        try{
            Object.keys(localStorage).filter(key=>
                key.startsWith('hf_private_bank_v1_') ||
                key.startsWith(LAST_SESSION_KEY_PREFIX+'private-')
            ).forEach(key=>localStorage.removeItem(key));
        }catch{}
    },[]);
    // 切换题库或账号时销毁上一份私有题库 Worker，避免旧数据跨会话残留。
    useEffect(()=>{
        setAllQuestionBank({});setPrivateBankSummary(null);setPrivateBankProvider(null);setPrivateBankAccessMode(null);
        setSearchKeyword('');setSearchResults([]);setShowSearchResults(false);setViewingRankQuestion(null);
        if(['quiz','memorize','mistakes','favorites'].includes(currentMode)){setCurrentMode('dashboard');setQuestions([]);setCurrentIndex(0);setSelectedIndices([]);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);}
        const previous=privateBankWorkerRef.current;privateBankWorkerRef.current=null;previous?.dispose();
        return ()=>{const worker=privateBankWorkerRef.current;if(worker){worker.dispose();privateBankWorkerRef.current=null;}};
    },[selectedSubject,currentUser?.id]);
    const nonMasteryQuestionIds = useMemo(() => new Set([
        ...NON_MASTERY_QUESTION_IDS,
        ...(activePrivateBankSummary?.nonMasteryIds||[]),
        ...Object.values(allQuestionBank || {}).flat().filter(q => q?.masteryEligible === false).map(q => q.id)
    ]), [allQuestionBank,activePrivateBankSummary]);
    useEffect(() => {
        if (!nonMasteryQuestionIds.size) return;
        if(activeTrialSubject){
            updateTrialProgress(prev=>{
                const mastered=(prev.mastered||[]).filter(id=>!nonMasteryQuestionIds.has(id));
                let correctStreaks=prev.correctStreaks||{},changed=mastered.length!==(prev.mastered||[]).length;
                for(const id of nonMasteryQuestionIds){
                    if(Object.prototype.hasOwnProperty.call(correctStreaks,id)){
                        if(correctStreaks===prev.correctStreaks)correctStreaks={...correctStreaks};
                        delete correctStreaks[id];changed=true;
                    }
                }
                return changed?{...prev,mastered,correctStreaks}:prev;
            });
            return;
        }
        setMasteredIds(prev => {
            const next = new Set(Array.from(prev).filter(id => !nonMasteryQuestionIds.has(id)));
            return next.size === prev.size ? prev : next;
        });
        setCorrectStreaks(prev => {
            let next = prev;
            for (const id of nonMasteryQuestionIds) {
                if (Object.prototype.hasOwnProperty.call(next, id)) {
                    if (next === prev) next = {...prev};
                    delete next[id];
                }
            }
            return next;
        });
    }, [nonMasteryQuestionIds,activeTrialSubject]);
    // 学习数据
    // 动态计算当前选中学科下的错题数量，实现错题卡片学科隔离
    const currentWrongCount = useMemo(() => {
        if(activePrivateBankSummary)return activePrivateBankSummary.questionIds.filter(id=>effectiveWrongIds.has(id)).length;
        if (!allQuestionBank) return 0;
        const currentQs = Object.values(allQuestionBank).flat();
        return currentQs.filter(q => effectiveWrongIds.has(q.id)).length;
    }, [allQuestionBank,activePrivateBankSummary,effectiveWrongIds]);
    const [lastSessions, setLastSessions] = useState({});
    const loadedSessionSubjectsRef = useRef(new Set());
    const mutatedSessionSubjectsRef = useRef(new Set());
    const cancelSessionSaveRef = useRef(null);
    const [privatePracticeRevision,setPrivatePracticeRevision]=useState(0);
    const privateLastSession=useMemo(()=>activePrivateBankSummary&&currentSubject?.privateBank&&bankStatus==='ready'
        ?restorePrivatePractice(readPrivatePractice(currentUser?.id,selectedSubject,currentSubject.version),activePrivateBankSummary):null,
        [activePrivateBankSummary,currentUser?.id,selectedSubject,currentSubject?.version,bankStatus,privatePracticeRevision]);
    const trialLastSession=useMemo(()=>{
        if(!activeTrialSubject||bankStatus!=='ready')return null;
        const subjectId='private-'+activeTrialSubject.bankId;
        const rows=Object.values(allQuestionBank).flat();
        const saved=readPrivatePractice('trial:'+String(currentUser?.id??'guest')+':'+activeTrialSubject.snapshotKey,subjectId,1);
        const restored=restorePrivatePractice(saved,{questions:rows});
        return restored?{...restored,subjectId:activeTrialSubject.id}:null;
    },[activeTrialSubject,bankStatus,allQuestionBank,currentUser?.id,privatePracticeRevision]);
    const lastSession = activeTrialSubject?trialLastSession:currentSubject?.privateBank?privateLastSession:(selectedSubject ? (lastSessions[selectedSubject] || null) : null);

    const setSubjectLastSession = (subjectId, session) => {
        if (!subjectId) return;
        if(String(subjectId).startsWith('trial-')){
            if(activeTrialSubject?.id!==subjectId)return;
            const privateId='private-'+activeTrialSubject.bankId;
            const uid='trial:'+String(currentUser?.id??'guest')+':'+activeTrialSubject.snapshotKey;
            if(session)writePrivatePractice(uid,privateId,1,{...session,subjectId:privateId});
            else clearPrivatePractice(uid,privateId);
            setPrivatePracticeRevision(v=>v+1);
            return;
        }
        if (String(subjectId).startsWith('private-')) {
            const version=privateSubjects.find(s=>s.id===subjectId)?.version;
            if(session&&activePrivateBankSummary&&selectedSubject===subjectId)writePrivatePractice(currentUser?.id,subjectId,version,session);
            else if(!session)clearPrivatePractice(currentUser?.id,subjectId);
            setPrivatePracticeRevision(v=>v+1);
            return;
        }
        cancelSessionSaveRef.current?.();
        const normalized = session ? normalizeLastSession(session, subjectId) : null;
        loadedSessionSubjectsRef.current.add(subjectId);
        mutatedSessionSubjectsRef.current.add(subjectId);
        setLastSessions(prev => {
            const next = { ...prev };
            if (normalized) next[subjectId] = normalized;
            else delete next[subjectId];
            return next;
        });
        if (normalized) {
            saveSubjectLastSession(subjectId, normalized).catch(console.error);
        } else {
            removeSubjectLastSession(subjectId).catch(console.error);
        }
    };
    const [hydrated, setHydrated] = useState(false);
    const [hydrationError, setHydrationError] = useState(false);
    const [hydrationAttempt, setHydrationAttempt] = useState(0);
    const [hydrationProgress, setHydrationProgress] = useState({percent:0,detail:'正在连接本地数据库…'});

    // 新增：根据当前选中学科加载的题库，实现对已掌握、已背诵、已刷过题目以及历史记录的 100% 精准学科隔离
    const currentSubjectQids = useMemo(() => {
        if(activePrivateBankSummary)return new Set(activePrivateBankSummary.questionIds);
        if (!allQuestionBank) return new Set();
        const ids = Object.values(allQuestionBank).flat().map(q => q.id);
        return new Set(ids);
    }, [allQuestionBank,activePrivateBankSummary]);

    const currentMasteredIds = useMemo(() => {
        const filtered = Array.from(effectiveMasteredIds).filter(id => currentSubjectQids.has(id) && !nonMasteryQuestionIds.has(id));
        return new Set(filtered);
    }, [effectiveMasteredIds, currentSubjectQids, nonMasteryQuestionIds]);

    const currentMemorizedIds = useMemo(() => {
        const filtered = Array.from(effectiveMemorizedIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveMemorizedIds, currentSubjectQids]);

    const currentBrushedIds = useMemo(() => {
        const filtered = Array.from(effectiveBrushedIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveBrushedIds, currentSubjectQids]);

    const currentFavoriteIds = useMemo(() => {
        const filtered = Array.from(effectiveFavoriteIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveFavoriteIds, currentSubjectQids]);

    const getSharedXigaiPair = questionId => {
        const mapping=sharedXigaiProgressMap;
        if(!mapping||mapping.uid!==String(currentUser?.id)||mapping.bankId!==SHARED_XIGAI_PRIVATE_BANK_ID)return null;
        return mapping.pairs.find(pair=>pair.publicId===questionId||pair.privateId===questionId)||null;
    };

    const toggleFavorite = (questionId) => {
        if (!questionId) return;
        if (!effectiveFavoriteIds.has(questionId)) favoriteGuide.showOnce();
        if(activeTrialSubject){
            if(!currentSubjectQids.has(questionId))return;
            updateTrialProgress(prev=>{
                const favorites=new Set(prev.favorites||[]);
                if(favorites.has(questionId))favorites.delete(questionId);else favorites.add(questionId);
                return {...prev,favorites:[...favorites]};
            });
            return;
        }
        const pair=getSharedXigaiPair(questionId);
        const ids=pair?[pair.publicId,pair.privateId]:[questionId];
        const shouldAdd=!effectiveFavoriteIds.has(questionId);
        setFavoriteIds(prev => {
            const next = new Set(prev);
            for(const id of ids){if(shouldAdd)next.add(id);else next.delete(id);}
            return next;
        });
    };

    const toggleMastered = (questionId) => {
        const pair=getSharedXigaiPair(questionId);
        if (!questionId || nonMasteryQuestionIds.has(questionId) || pair?.masteryEligible===false) return;
        const ids=pair?[pair.publicId,pair.privateId]:[questionId];
        const currentlyMastered = effectiveMasteredIds.has(questionId);
        if(activeTrialSubject){
            updateTrialProgress(prev=>{
                const mastered=new Set(prev.mastered||[]),wrong=new Set(prev.wrong||[]),streaks={...(prev.correctStreaks||{})};
                if(currentlyMastered){mastered.delete(questionId);delete streaks[questionId];}
                else{mastered.add(questionId);wrong.delete(questionId);}
                return {...prev,mastered:[...mastered],wrong:[...wrong],correctStreaks:streaks};
            });
            return;
        }
        setMasteredIds(prev => {
            const next = new Set(prev);
            for(const id of ids){if(currentlyMastered)next.delete(id);else next.add(id);}
            return next;
        });
        if (currentlyMastered) {
            setCorrectStreaks(prev => {
                if (!ids.some(id=>prev[id])) return prev;
                const next = {...prev};
                for(const id of ids)delete next[id];
                return next;
            });
        } else {
            setWrongIds(prev => {
                if (!ids.some(id=>prev.has(id))) return prev;
                const next = new Set(prev);
                for(const id of ids)next.delete(id);
                return next;
            });
        }
    };

    const handleMasterThresholdChange = (rawVal) => {
        const nextThreshold = saveMasterThreshold(rawVal);
        setMasterThreshold(nextThreshold);
        setCustomThresholdInput(String(nextThreshold));
    };

    const hanziAccountKey=String(currentUser?.id??'guest');
    const [hanziLearningSnapshot,setHanziLearningSnapshot]=useState(null);
    useEffect(()=>{
        if(selectedSubject!=='cql-hanzi')return;
        let active=true,request=0;
        const refresh=async()=>{
            const n=++request;
            try{
                const data=await loadLearning(currentUser,'cql-hanzi');
                if(active&&n===request)setHanziLearningSnapshot({account:hanziAccountKey,events:data.events||[]});
            }catch{if(active&&n===request)setHanziLearningSnapshot({account:hanziAccountKey,events:[]});}
        };
        const unsubscribe=subscribeLearning(currentUser,'cql-hanzi',refresh);
        refresh();
        return ()=>{active=false;unsubscribe();};
    },[selectedSubject,hanziAccountKey]);
    const hanziRevisionSeen = id=>hanziSeen(id,brushedIds,history,memorizedIds,masteredIds,hanziLearningSnapshot?.account===hanziAccountKey?hanziLearningSnapshot.events:[]);
    const hanziNoticeChanges=selectedSubject==='cql-hanzi'?HANZI_CHANGES.filter(c=>c.primary||hanziRevisionSeen(c.questionId)):[];
    const currentHistory = useMemo(() => {
        const source=activeTrialSubject?(trialProgress?.history||[]):history;
        return source.filter(h => h && h.questionId && currentSubjectQids.has(h.questionId));
    }, [history, currentSubjectQids, activeTrialSubject, trialProgress]);
    const filterProgressBySubject = (items = [], subjectId = 'all') => {
        if (subjectId === 'all') return items;
        return items.filter(item => getQuestionSubjectId(item) === subjectId);
    };
    const filterHistoryBySubject = (items = [], subjectId = 'all') => {
        if (subjectId === 'all') return items;
        return items.filter(h => h && h.questionId && getQuestionSubjectId(h.questionId) === subjectId);
    };
    const sanitizeCloudIds = (ids = []) => itemsWithoutCustom(filterProgressBySubject(ids, 'all'));
    const sanitizeCloudHistory = (items = []) => filterHistoryBySubject(items, 'all').filter(h => h && h.questionId && !String(h.questionId).startsWith('custom_'));
    const itemsWithoutCustom = (items = []) => items.filter(id => id && !String(id).startsWith('custom_'));
    const getProgressSnapshot = (subjectId = 'all') => {
        const brushed = filterProgressBySubject(Array.from(brushedIds), subjectId);
        const memorized = filterProgressBySubject(Array.from(memorizedIds), subjectId);
        const mastered = filterProgressBySubject(Array.from(masteredIds).filter(id => !nonMasteryQuestionIds.has(id)), subjectId);
        const wrong = filterProgressBySubject(Array.from(wrongIds), subjectId);
        const favorite = filterProgressBySubject(Array.from(favoriteIds), subjectId);
        const hist = filterHistoryBySubject(history, subjectId);
        return { brushed, memorized, mastered, wrong, favorite, history: hist };
    };
    const dedupeAndSortHistory = (items = []) => {
        const byKey = new Map();
        for (const historyEntry of migrateHanziHistory(items || [])) {
            if (!historyEntry) continue;
            const key = historyEntry.id || `${historyEntry.timestamp}-${historyEntry.questionId}`;
            const previous = byKey.get(key);
            if (!previous) {
                byKey.set(key, historyEntry);
                continue;
            }
            const previousRevision = Number(previous.answerRevisionVersion) || 0;
            const nextRevision = Number(historyEntry.answerRevisionVersion) || 0;
            let selected = !previous.hanziLegacyQuestionId && historyEntry.hanziLegacyQuestionId
                ? historyEntry
                : previous;
            const revision = Math.max(previousRevision, nextRevision);
            if (revision > 0 && Number(selected.answerRevisionVersion) !== revision) {
                selected = { ...selected, answerRevisionVersion: revision };
            }
            const countMastered = previous.countMastered === false || historyEntry.countMastered === false
                ? false
                : previous.countMastered === true || historyEntry.countMastered === true
                    ? true
                    : undefined;
            if (typeof countMastered === 'boolean' && selected.countMastered !== countMastered) {
                selected = { ...selected, countMastered };
            }
            byKey.set(key, selected);
        }
        return [...byKey.values()].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    };
    const toStorableCustomSubject = (s) => ({
        id: s?.id,
        name: s?.name || s?.shortName || s?.id || '自定义题库',
        shortName: s?.shortName || s?.name || s?.id || '自定义',
        icon: s?.icon || '📚',
        category: s?.category || '自建题库',
        isCustom: true,
        lectures: Array.isArray(s?.lectures)
            ? s.lectures.map((l, i) => ({ id: l?.id ?? (i + 1), name: l?.name || `章节${l?.id ?? (i + 1)}` }))
            : []
    });
    const normalizeCustomSubjects = (list = []) => {
        if (!Array.isArray(list)) return [];
        return list.filter(s => s && s.id && s.isCustom).map(toStorableCustomSubject);
    };

    // 交互状态
    const [quizConfig, setQuizConfig] = useState({lectureId: 0, count: 20, customCount: 20, type: [...QUIZ_QUESTION_TYPE_VALUES], filter: 'all'});
    const [showMobilePracticeFilters, setShowMobilePracticeFilters] = useState(false);
    const [mobileDraftQuizConfig, setMobileDraftQuizConfig] = useState(null);
    const [mobileDraftThreshold, setMobileDraftThreshold] = useState(2);
    const [mobileDraftCustomThreshold, setMobileDraftCustomThreshold] = useState('2');
    const [questions, setQuestions] = useState([]);
    const [syncStatus, setSyncStatus] = useState(null);
    const [syncMsg, setSyncMsg] = useState("");
    const [showResetModal, setShowResetModal] = useState(false);
    const [studyCompletion,setStudyCompletion]=useState(null);
    const [currentMode, setCurrentMode] = useState('dashboard');
    const [currentIndex, setCurrentIndex] = useState(0);
    const [privateActiveQuestion,setPrivateActiveQuestion]=useState(null);
    const [privateQuestionError,setPrivateQuestionError]=useState('');
    const [privateQuestionRetry,setPrivateQuestionRetry]=useState(0);
    const isQuestionMode=['quiz','memorize','mistakes','favorites'].includes(currentMode);
    const privateActiveQuestionId=questions[currentIndex]?.id;
    useEffect(()=>{
        if(!activePrivateBankProvider||!isQuestionMode||!privateActiveQuestionId){setPrivateActiveQuestion(null);return;}
        let active=true;setPrivateActiveQuestion(null);setPrivateQuestionError('');
        activePrivateBankProvider.getQuestion(privateActiveQuestionId).then(question=>{if(!question)throw new Error('题目不存在，请重新打开题库');if(active)setPrivateActiveQuestion(question);}).catch(error=>{if(active){setPrivateActiveQuestion(null);setPrivateQuestionError(error.message||'题目读取失败');}});
        return ()=>{active=false;};
    },[activePrivateBankProvider,isQuestionMode,privateActiveQuestionId,privateQuestionRetry]);
    const currentQuestion=isQuestionMode?(selectedSubject?.startsWith('private-')?(privateActiveQuestion?.id===privateActiveQuestionId?privateActiveQuestion:null):(questions[currentIndex]||null)):null;
    const [showExplanation, setShowExplanation] = useState(false);
    const [selectedIndices, setSelectedIndices] = useState([]);
    const [selectedByQuestion, setSelectedByQuestion] = useState({});
    const [fillInputs, setFillInputs] = useState([]);
    const [fillInputsByQuestion, setFillInputsByQuestion] = useState({});
    const [isAnswered, setIsAnswered] = useState(false);
    const [answerResults, setAnswerResults] = useState({});
    // 首页统计：缓存先展示，每五分钟只读刷新；资源保护触发后由 API 守卫自动降频并在恢复后重试。
    const [onlineCount, setOnlineCount] = useState(null);
    const [siteMetrics,setSiteMetrics]=useState(readSiteMetricsCache);
    useEffect(()=>{
        // Do not count local development/preview traffic. Guests and signed-in users count alike.
        const production=['https://qbank.junpgle.me','https://cxcy.junpgle.me'].includes(window.location.origin);
        const local=['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
        if(!production&&!local)return;
        let active=true;
        let inFlight=false;
        let lastAttemptAt=0;
        const refreshInterval=5*60_000;
        const load=({force=false,immediate=false}={})=>{
            if(!active||inFlight||document.visibilityState==='hidden'||navigator.onLine===false)return;
            if(api.isCloudSyncPaused?.()){
                setSiteMetrics(previous=>previous?{...previous,cached:true}:previous);
                return;
            }
            const now=Date.now();
            const minimumInterval=immediate?0:force?5*60_000:refreshInterval;
            if(now-lastAttemptAt<minimumInterval)return;
            lastAttemptAt=now;
            inFlight=true;
            loadSiteMetrics(api,{readOnly:!production,force}).then(data=>{
                if(active){setSiteMetrics(data);if(data.onlineCount!==null)setOnlineCount(data.onlineCount);}
            }).catch(err=>{
                if(active){
                    setSiteMetrics(previous=>previous?{...previous,cached:true}:previous);
                    console.warn('站点统计获取失败',err.message);
                }
            }).finally(()=>{inFlight=false;});
        };
        const handleOnline=()=>load({immediate:true,force:true});
        const handleFocus=()=>load({force:true});
        const handleVisibility=()=>{if(document.visibilityState==='visible')load({force:true});};
        if(navigator.onLine!==false)load();
        const timer=window.setInterval(()=>load(),refreshInterval);
        window.addEventListener('online',handleOnline);
        window.addEventListener('focus',handleFocus);
        document.addEventListener('visibilitychange',handleVisibility);
        return ()=>{
            active=false;
            window.clearInterval(timer);
            window.removeEventListener('online',handleOnline);
            window.removeEventListener('focus',handleFocus);
            document.removeEventListener('visibilitychange',handleVisibility);
        };
    },[]);
    // 新功能状态
    const [wrongQuestionRanking, setWrongQuestionRanking] = useState([]);
    const [rankingLoading,setRankingLoading]=useState(false);
    const [rankingError,setRankingError]=useState('');
    const [viewingRankQuestion, setViewingRankQuestion] = useState(null);
    // 统一管理评论和解析的状态：{ [questionId]: { comments: [], explanations: [] } }
    const [questionThread, setQuestionThread] = useState({});
    const [showExplanationForm, setShowExplanationForm] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [newExplanation, setNewExplanation] = useState('');
    const [customNotes, setCustomNotes] = useState({});
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingCommentContent, setEditingCommentContent] = useState('');
    const [editingExplanationId, setEditingExplanationId] = useState(null);
    const [editingExplanationContent, setEditingExplanationContent] = useState('');
    const commentSectionRef = useRef(null);
    const searchSectionRef = useRef(null);
    const runTransition = (callback, {animateNavCenter = true} = {}) => {
        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const root=document.documentElement;
            if(animateNavCenter)root.classList.add('qbank-nav-center-transition');
            const transition=document.startViewTransition(() => {
                flushSync(callback);
            });
            // 跳过快照动画不代表业务更新失败；避免未处理的动画 Promise 拒绝。
            transition.ready.catch(()=>{});
            transition.finished.catch(error=>console.error('页面转场未完成',error));
            if(animateNavCenter){
                const clearNavTransition=()=>root.classList.remove('qbank-nav-center-transition');
                transition.finished.then(clearNavTransition,clearNavTransition);
            }
        } else {
            callback();
        }
    };
    // 版本状态
    const [updatePending, setUpdatePending] = useState(false);
    const showUpdateModal = updatePending && active && !inSquare && currentMode === 'dashboard'
        && !studyCompletion && !showLoginScreen;
    const dismissedUpdateVersionRef = useRef('');
    const versionRequestRef = useRef(false);
    const lastVersionAttemptRef = useRef(0);
    const [remoteVersionInfo, setRemoteVersionInfo] = useState({version: '', log: ''});
    // API 额度受限状态
    const [apiLimitReached, setApiLimitReached] = useState(false);
    const [selectorModal, setSelectorModal] = useState({
        open: false,
        title: '',
        description: '',
        allowMulti: false,
        options: [],
        selectedValues: []
    });
    const selectorResolveRef = useRef(null);
    // 批量发送题目状态策略（随 sync-all 合并发送，攒够 40 题或切后台/定时同步时统一提交）
    const statsBuffer = useRef([]);
    const statsOwnerRef=useRef(null);
    const statsWriteRef=useRef(Promise.resolve());
    const statsKey=uid=>'app_attempt_outbox_v1:'+uid;
    const isPrivateQuestionId=questionId=>typeof questionId==='string'&&questionId.startsWith('PRV-');
    const writeStats=(uid,add=[],ack=[])=>{
        const run=async()=>{
            const old=await localforage.getItem(statsKey(uid))||[];
            const removed=new Set(ack);
            const merged=[...new Map([...old,...add].filter(x=>x?.attemptId&&!removed.has(x.attemptId)&&!isPrivateQuestionId(x.questionId)).map(x=>[x.attemptId,x])).values()];
            await localforage.setItem(statsKey(uid),merged);
            return merged;
        };
        const p=statsWriteRef.current.catch(()=>{}).then(()=>navigator.locks?navigator.locks.request('qbank-attempt-outbox:'+uid,run):run());
        statsWriteRef.current=p;
        return p;
    };
    // 私有题库统计单独排队：仅保存题库/题目编号、正确性和随机尝试 ID，不保存题干、选项或作答内容。
    const privateStatsBuffer=useRef([]);
    const privateStatsWriteRef=useRef(Promise.resolve());
    const privateStatsKey=uid=>'app_private_attempt_outbox_v1:'+uid;
    const writePrivateStats=(uid,add=[],ack=[])=>{
        const run=async()=>{
            const old=await localforage.getItem(privateStatsKey(uid))||[];
            const removed=new Set(ack);
            const normalize=item=>{
                if(!item||typeof item.bankId!=='string'||!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(item.bankId)||
                    typeof item.attemptId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.attemptId)||
                    typeof item.questionId!=='string'||!item.questionId.startsWith('PRV-'+item.bankId+'-Q')||
                    !/^[1-9][0-9]*$/.test(item.questionId.slice(('PRV-'+item.bankId+'-Q').length))||
                    !Number.isSafeInteger(Number(item.version))||Number(item.version)<1||
                    typeof item.isCorrect!=='boolean'||typeof item.statsEpoch!=='string')return null;
                return {bankId:item.bankId,version:Number(item.version),attemptId:item.attemptId,questionId:item.questionId,isCorrect:item.isCorrect,statsEpoch:item.statsEpoch};
            };
            const merged=[...new Map([...old,...add].map(normalize).filter(x=>x&&!removed.has(x.attemptId)).map(x=>[x.attemptId,x])).values()];
            await localforage.setItem(privateStatsKey(uid),merged);
            return merged;
        };
        const p=privateStatsWriteRef.current.catch(()=>{}).then(()=>navigator.locks?navigator.locks.request('qbank-private-attempt-outbox:'+uid,run):run());
        privateStatsWriteRef.current=p;
        return p;
    };
    const BATCH_THRESHOLD = 40;
    const VERSION_CHECK_INTERVAL = 6 * 60 * 60 * 1000;
    const INITIAL_SYNC_COOLDOWN = 2 * 60 * 1000;
    const HEARTBEAT_IDLE_LIMIT = 15 * 60 * 1000;
    const lastActiveAtRef = useRef(Date.now());
    const lastHeartbeatAtRef = useRef(0);
    const inflightThreadIdsRef = useRef(new Set());
    // 统一处理 API 限制错误 (适配 Cloudflare 429 错误)
    const checkApiLimitError = (error) => {
        if (!error) return;
        // 如果后端返回 429 或者错误信息包含 limit
        if (error.status === 429 || (error.message && error.message.toLowerCase().includes('limit'))) {
            setApiLimitReached(true);
            console.error("API Daily Limit Exceeded");
        }
    };
    useEffect(() => {
        if (selectedSubject) {
            lastSelectedSubjectRef.current = selectedSubject;
        }
    }, [selectedSubject]);
    useEffect(() => {
        // 兜底恢复：如果学科被异常清空，但仍有练习会话，则恢复到上一次有效学科
        if (!selectedSubject && questions.length > 0 && ['quiz', 'memorize', 'mistakes', 'favorites', 'dashboard'].includes(currentMode)) {
            const fallback = lastSelectedSubjectRef.current;
            if (fallback) {
                setSelectedSubject(fallback);
            }
        }
    }, [selectedSubject, questions.length, currentMode]);
    const openSubjectSelectorModal = ({title, description, options, allowMulti = false, defaultValues = []}) => {
        return new Promise((resolve) => {
            selectorResolveRef.current = resolve;
            setSelectorModal({
                open: true,
                title: title || '选择题库',
                description: description || '',
                allowMulti,
                options: options || [],
                selectedValues: Array.isArray(defaultValues) ? defaultValues : []
            });
        });
    };
    const closeSubjectSelectorModal = (result = null) => {
        setSelectorModal(prev => ({...prev, open: false}));
        if (selectorResolveRef.current) {
            selectorResolveRef.current(result);
            selectorResolveRef.current = null;
        }
    };
    // ==========================================
    // 🚀 优化逻辑 2: 多合一聚合同步 (心跳 + 进度双向同步 + 答题统计 + 版本检查)
    // ==========================================
    const progressDirtyRef = useRef(false);
    const latestSyncDataRef = useRef(null);
    const journalRef = useRef(null);
    const [journalReady,setJournalReady]=useState(false);
    const journalWriteRef=useRef(Promise.resolve());
    const journalFailuresRef=useRef(new Map());
    const loginProgressRef=useRef(null);
    const globalSyncRef=useRef(null);
    const syncTimerRef=useRef(null);
    const syncRetryRef=useRef(0);
    const lastPullRef=useRef(0);
    const initialReadUidRef=useRef(null);
    const journalKey=uid=>'app_progress_journal_v2:'+uid;
    const currentView=()=>normalizeProgress(latestSyncDataRef.current||{});
    const withJournalLock=(uid,fn)=>navigator.locks?navigator.locks.request('qbank-progress-journal:'+uid,fn):fn();
    const persistJournal=(j,mode='local',cloud=null,ack=[])=>{
        const previous=journalRef.current;
        journalRef.current=j;
        progressDirtyRef.current=!!j.pending.length;
        const uid=j.userId;
        const prior=String(previous?.userId)===String(uid)?previous:null;
        journalWriteRef.current=journalWriteRef.current.catch(()=>{}).then(()=>
            writeJournalWithRecovery(journalFailuresRef.current,prior,j,mode,cloud,ack,merge=>
                withJournalLock(uid,async()=>{
                    const stored=await localforage.getItem(journalKey(uid));
                    const next=merge(stored);
                    await localforage.setItem(journalKey(uid),next);
                    return next;
                })
            )
        ).catch(err=>{console.error('进度增量本地保存失败',err);setSyncStatus('error');setSyncMsg('本地进度保存失败');return null;});
        return journalWriteRef.current;
    };
    const applyView=rawView=>{
        const view=normalizeProgress(rawView);
        const snap=latestSyncDataRef.current||{};
        const next={};
        for(const k of FIELDS)next[k]=new Set([...view[k],...Array.from(snap[k]||[]).filter(id=>String(id).startsWith('custom_'))]);
        next.history=[...view.history,...(snap.history||[]).filter(h=>String(h?.questionId).startsWith('custom_'))].sort((x,y)=>Date.parse(y.timestamp)-Date.parse(x.timestamp));
        latestSyncDataRef.current={...snap,...next};
        setBrushedIds(next.brushedIds);setMemorizedIds(next.memorizedIds);setMasteredIds(next.masteredIds);setWrongIds(next.wrongIds);setFavoriteIds(next.favoriteIds);setHistory(next.history);
    };
    function captureProgress(){
        const j=journalRef.current;
        if(!j||String(j.userId)!==String(latestSyncDataRef.current?.currentUser?.id))return j;
        const next=observeJournal(j,currentView());
        if(next!==j)persistJournal({...next,dirtySince:j.dirtySince||Date.now(),lastChange:Date.now()});
        return journalRef.current;
    }
    function scheduleProgressSync(){
        clearTimeout(syncTimerRef.current);
        const j=journalRef.current;
        const snap=latestSyncDataRef.current;
        if(!snap?.currentUser||!snap.hydrated||snap.apiLimitReached||navigator.onLine===false||String(j?.userId)!==String(snap.currentUser.id))return;
        if(!(snap.currentUser.privacy?.cloudSync&&j?.pending.length)&&!(snap.currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length)))return;
        const now=Date.now();
        const due=Math.max(syncRetryRef.current,Math.min((j?.dirtySince||now)+300000,(j?.lastChange||now)+30000));
        syncTimerRef.current=setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),Math.max(0,due-now));
    }

    const applyRemoteVersion = (versionRes) => {
        if (!versionRes?.success) return;
        try {
            localStorage.setItem('app_version_checked_at', String(Date.now()));
        } catch {
            // 忽略 localStorage 异常
        }
        if (versionRes && versionRes.success) {
            const latestVersion = String(versionRes.value || versionRes.version || versionRes.data?.value || '').trim();
            const changelog = versionRes.changelog || versionRes.data?.changelog || '修复了一些已知问题并提升了稳定性。';
            if (isNewerVersion(latestVersion, CURRENT_APP_VERSION) && latestVersion !== dismissedUpdateVersionRef.current) {
                setRemoteVersionInfo({
                    version: latestVersion,
                    log: changelog
                });
                setUpdatePending(true);
            }
        }
    };

    const needsVersionCheck = () => {
        try {
            const lastChecked = Number(localStorage.getItem('app_version_checked_at') || 0);
            return Date.now() - lastChecked >= VERSION_CHECK_INTERVAL;
        } catch {
            return true;
        }
    };

    const performGlobalSync = (options={}) => {
        if(globalSyncRef.current)return globalSyncRef.current;
        const uid=latestSyncDataRef.current?.currentUser?.id;
        const work=()=>runGlobalSync(options);
        const p=(navigator.locks&&uid?navigator.locks.request('qbank-progress-network:'+uid,work):work()).finally(()=>{globalSyncRef.current=null;scheduleProgressSync();});
        globalSyncRef.current=p;
        return p;
    };
    const flushPrivateStats=async(uid,keepalive=false)=>{
        const saved=await writePrivateStats(uid);
        const pending=[...new Map([...saved,...privateStatsBuffer.current].map(item=>[item.attemptId,item])).values()];
        privateStatsBuffer.current=pending;
        if(!api.getCurrentUser()?.privacy?.shareStats){
            if(pending.length)await writePrivateStats(uid,[],pending.map(item=>item.attemptId));
            privateStatsBuffer.current=[];
            return;
        }
        const grouped=new Map();
        for(const item of pending){if(!grouped.has(item.bankId))grouped.set(item.bankId,[]);grouped.get(item.bankId).push(item);}
        for(const [bankId,items] of grouped){
            for(let offset=0;offset<items.length;offset+=100){
                if(String(api.getCurrentUser()?.id)!==String(uid))return;
                const batch=items.slice(offset,offset+100);
                try{
                    const payload=batch.map(({version,attemptId,questionId,isCorrect,statsEpoch})=>({version,attemptId,questionId,isCorrect,statsEpoch}));
                    const response=await api.submitPrivateBankStats(bankId,payload,keepalive?{keepalive:true}:{});
                    if(!response?.success||!Array.isArray(response.statsAck))throw Error('私有题库统计未获服务器确认');
                    const ack=response.statsAck.filter(id=>batch.some(item=>item.attemptId===id));
                    if(ack.length){
                        await writePrivateStats(uid,[],ack);
                        const acknowledged=new Set(ack);
                        privateStatsBuffer.current=privateStatsBuffer.current.filter(item=>!acknowledged.has(item.attemptId));
                    }
                }catch(error){
                    // 题库已删除或授权已撤销时，不再无限重试这批本地匿名统计。
                    if([401,403,404].includes(Number(error?.status))){
                        const discarded=batch.map(item=>item.attemptId);
                        await writePrivateStats(uid,[],discarded);
                        const discardedSet=new Set(discarded);
                        privateStatsBuffer.current=privateStatsBuffer.current.filter(item=>!discardedSet.has(item.attemptId));
                        continue;
                    }
                    throw error;
                }
            }
        }
    };
    const runGlobalSync = async ({
        includeProgress=false,includeStats=false,pullProgress=false,checkVersion=false,heartbeat=true,keepalive=false,manual=false,readOnly=false
    }={})=>{
        const snapshot=latestSyncDataRef.current;
        let j=captureProgress();
        if(!snapshot?.currentUser||!snapshot.hydrated||snapshot.apiLimitReached||!j||navigator.onLine===false)return null;
        if(!manual&&Date.now()<syncRetryRef.current)return null;
        const uid=snapshot.currentUser.id;
        const privacy=api.getCurrentUser()?.privacy;
        if(!privacy?.accepted||api.isCloudSyncPaused())return null;
        const guardState=await api.getResourceStatus();
        if(guardState?.level>=1){includeStats=false;heartbeat=false;checkVersion=false;}
        if(!privacy.cloudSync){includeProgress=false;pullProgress=false;heartbeat=false;}
        if(!privacy.shareStats){
            includeStats=false;statsBuffer.current=[];
            try{
                const pending=await writePrivateStats(uid);
                if(pending.length)await writePrivateStats(uid,[],pending.map(item=>item.attemptId));
            }catch(error){console.warn('清理未共享的私有题库统计失败',error);}
            privateStatsBuffer.current=[];
        }
        if(String(j.userId)!==String(uid))return null;
        const durable=await journalWriteRef.current;
        const disk=durable===null?null:await localforage.getItem(journalKey(uid)).catch(()=>null);
        if(String(api.getCurrentUser()?.id)!==String(uid))return null;
        if(disk?.view&&Array.isArray(disk.pending)&&String(disk.userId)===String(uid)){
            const local=captureProgress();
            const pending=coalesceOps(disk.pending,local.pending.filter(o=>!j.pending.some(x=>x.id===o.id)));
            j={...disk,view:applyOps(disk.view,pending),pending};
            journalRef.current=j;progressDirtyRef.current=!!pending.length;applyView(j.view);
        }
        if(readOnly||(privacy.cloudSync&&needsInitialProgressRead(j.view,initialReadUidRef.current===String(uid)))){
            if(!privacy.cloudSync)return null;
            try{
                setSyncStatus('uploading');setSyncMsg('正在读取云端学习记录…');
                const cloud=parseProgressRead(await api.getUserProgress());
                if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
                const latest=captureProgress();
                const next={...latest,view:reconcileProgress(cloud,latest.view,latest.pending),lastPull:Date.now()};
                applyView(next.view);
                const saved=await persistJournal(next,'remote',cloud,[]);
                if(!saved)throw Error('本地进度保存失败，未完成恢复');
                if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
                // Keep edits observed while the read request was in flight.
                const current=journalRef.current;
                const pending=coalesceOps(saved.pending,current.pending);
                const restored={...saved,pending,view:applyOps(saved.view,pending)};
                journalRef.current=restored;
                progressDirtyRef.current=!!pending.length;
                applyView(restored.view);
                lastPullRef.current=restored.lastPull;
                initialReadUidRef.current=String(uid);
                syncRetryRef.current=0;
                invalidateReportBundleCache();
                setSyncStatus('success');setSyncMsg('已读取云端学习记录');
                return {success:true,progress:cloud};
            }catch(e){
                syncRetryRef.current=Date.now()+60000;
                checkApiLimitError(e);
                setSyncStatus('error');setSyncMsg('云端记录读取失败，本地数据保留');
                return null;
            }
        }
        const ops=includeProgress?j.pending.slice(0,keepalive?100:1500):[];
        if(includeStats){
            try{const saved=await writeStats(uid);if(String(api.getCurrentUser()?.id)!==String(uid))return null;statsBuffer.current=[...new Map([...saved,...statsBuffer.current.filter(x=>statsOwnerRef.current===String(uid))].map(x=>[x.attemptId,x])).values()];statsOwnerRef.current=String(uid);}catch(err){console.warn('读取待同步答题统计失败',err);}
            try{await flushPrivateStats(uid,keepalive);}catch(err){console.warn('私有题库匿名统计上报失败，稍后重试',err);}
        }
        const stats=includeStats?statsBuffer.current.slice(0,50):[];
        if(!ops.length&&!stats.length&&!pullProgress&&!checkVersion&&!heartbeat)return null;
        // Never acknowledge pending progress or stats until the server confirms.
        const payload={heartbeat,pullProgress:pullProgress||!!ops.length,checkVersion,stats:stats.length?stats:null,progressOps:ops.length||pullProgress?ops:null};
        if(keepalive&&new TextEncoder().encode(JSON.stringify(payload)).length>60000)return null;
        try{
            if(ops.length&&!keepalive){setSyncStatus('uploading');setSyncMsg('同步中…');}
            const res=await api.syncAll(payload,keepalive?{keepalive:true}:{});
            if(!res?.success)throw Error('服务器未确认同步');
            if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
            if(stats.length){
                if(!Array.isArray(res.statsAck)||stats.some(s=>!res.statsAck.includes(s.attemptId)))throw Error('答题统计未获确认，请先更新后端');
                const ids=new Set(res.statsAck);
                await writeStats(uid,[],res.statsAck);
                if(String(api.getCurrentUser()?.id)!==String(uid))return null;
                statsBuffer.current=statsBuffer.current.filter(s=>!ids.has(s.attemptId));
                // Invalidate only affected subjects; next ranking visit can refresh normally.
                for(const subjectId of new Set(stats.map(s=>getQuestionSubjectId(s.questionId)).filter(Boolean))){
                    delete rankingCacheRef.current[subjectId];
                    try{localStorage.removeItem('app_ranking_cache_'+subjectId);}catch{}
                }
            }
            if(payload.progressOps!==null)validateProgressSync(res,ops);
            if(res.onlineCount!==undefined)setOnlineCount(res.onlineCount);
            if(heartbeat)lastHeartbeatAtRef.current=Date.now();
            if(payload.progressOps!==null){
                const latest=captureProgress();
                const pending=acknowledgeOps(latest.pending,res.ack);
                const view=reconcileProgress(res.progress,latest.view,pending);
                const next={...latest,view,pending,lastPull:Date.now(),dirtySince:pending.length?latest.dirtySince:0,lastChange:pending.length?latest.lastChange:0};
                lastPullRef.current=next.lastPull;
                applyView(view);
                const saved=await persistJournal(next,'remote',res.progress,res.ack);
                if(!saved)throw Error('云端已确认，本地进度保存失败');
                invalidateReportBundleCache();
                if(!keepalive){setSyncStatus('success');setSyncMsg(pending.length?'已同步，仍有待上传记录':'同步成功');}
            }
            syncRetryRef.current=0;
            if((res?.resourceStatus||guardState)?.level===1&&!keepalive){setSyncStatus('success');setSyncMsg('资源预警：统计与在线状态已暂停，学习进度仍可同步');}
            if(checkVersion&&res.appVersion)applyRemoteVersion(res.appVersion);
            return res;
        }catch(e){
            if(e?.code==='RESOURCE_PROTECTION_ACTIVE'){
                const resetAt=Date.parse(e.resourceStatus?.resetAt||'');
                syncRetryRef.current=Math.max(Date.now()+5*60*1000,Number.isFinite(resetAt)?resetAt+60_000:0);
                if(!keepalive){setSyncStatus('error');setSyncMsg('服务器资源保护中，云同步暂时暂停；本地进度已保存，额度恢复后自动补传');}
                return null;
            }
            syncRetryRef.current=Date.now()+60000;
            checkApiLimitError(e);
            console.error('普通题库同步失败',e);
            if(!keepalive){setSyncStatus('error');setSyncMsg(e.message||'同步失败，本地记录保留');}
            return null;
        }
    };

    useLayoutEffect(()=>{
        latestSyncDataRef.current={currentUser,hydrated,apiLimitReached,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,history};
        if(journalRef.current&&journalReady){
            const before=journalRef.current;
            const after=captureProgress();
            if(after!==before)scheduleProgressSync();
        }
    },[currentUser,hydrated,apiLimitReached,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,history,journalReady]);
    useEffect(()=>{
        if(!currentUser||!hydrated)return;
        const uid=currentUser.id;
        let cancelled=false;
        setJournalReady(false);
        if(statsOwnerRef.current!==String(uid)){statsOwnerRef.current=String(uid);statsBuffer.current=[];privateStatsBuffer.current=[];}
        if(currentUser.privacy?.shareStats){
            writeStats(uid).then(saved=>{if(!cancelled&&statsOwnerRef.current===String(uid)){statsBuffer.current=[...new Map([...saved,...statsBuffer.current].map(x=>[x.attemptId,x])).values()];scheduleProgressSync();}}).catch(err=>console.warn('答题统计恢复失败',err));
            writePrivateStats(uid).then(saved=>{if(!cancelled&&statsOwnerRef.current===String(uid)){privateStatsBuffer.current=[...new Map([...saved,...privateStatsBuffer.current].map(x=>[x.attemptId,x])).values()];scheduleProgressSync();}}).catch(err=>console.warn('私有题库统计恢复失败',err));
        }else{
            writePrivateStats(uid).then(saved=>writePrivateStats(uid,[],saved.map(item=>item.attemptId))).then(()=>{if(!cancelled)privateStatsBuffer.current=[];}).catch(err=>console.warn('清理未共享的私有题库统计失败',err));
        }
        const initialLocal=currentView();
        (async()=>{
            let saved=await localforage.getItem(journalKey(uid));
            if(cancelled)return;
            const local=currentView();
            let owner=null;try{owner=localStorage.getItem('qbank_progress_owner');}catch{}
            let j=saved?.view&&Array.isArray(saved.pending)?saved:makeJournal(owner&&owner!==String(uid)?{}:local);
            if(saved?.view){const edits=diffProgress(initialLocal,local);j={...j,view:applyOps(j.view,edits),pending:coalesceOps(j.pending,edits)};}
            j={...j,userId:uid};
            try{localStorage.setItem('qbank_progress_owner',String(uid));}catch{}
            const initial=loginProgressRef.current;
            const hasLoginProgress=initial&&String(initial.uid)===String(uid);
            if(hasLoginProgress){
                j.view=reconcileProgress(initial.progress,j.view,j.pending);
                j.lastPull=Date.now();loginProgressRef.current=null;
            }
            lastPullRef.current=j.lastPull||0;
            // The account journal is the durable source for pending removals and additions after reload.
            applyView(j.view);
            const stored=await persistJournal(j,hasLoginProgress?'remote':'init',hasLoginProgress?initial.progress:null);
            if(stored&&journalRef.current===j){journalRef.current=stored;progressDirtyRef.current=!!stored.pending.length;applyView(stored.view);}
            if(cancelled)return;
            setJournalReady(true);
        })().catch(e=>{console.error('进度日志加载失败',e);setSyncStatus('error');setSyncMsg('本地进度日志读取失败');});
        return ()=>{cancelled=true;clearTimeout(syncTimerRef.current);};
    },[currentUser?.id,hydrated]);
    useEffect(()=>{
        if(!currentUser||!hydrated||!journalReady||String(journalRef.current?.userId)!==String(currentUser.id))return;
        const refresh=()=>{
            if(document.hidden||navigator.onLine===false||api.isCloudSyncPaused())return;
            const uid=String(currentUser.id);
            if(api.getCurrentUser()?.privacy?.cloudSync&&needsInitialProgressRead(journalRef.current?.view,initialReadUidRef.current===uid)){
                performGlobalSync({readOnly:true,heartbeat:false});return;
            }
            const dirty=(currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length>0||privateStatsBuffer.current.length>0));
            const due=Date.now()-lastPullRef.current>=INITIAL_SYNC_COOLDOWN;
            if(dirty||due)performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true,checkVersion:needsVersionCheck()});
        };
        refresh();
        const recoveryTimer=setInterval(()=>{
            if(needsInitialProgressRead(journalRef.current?.view,initialReadUidRef.current===String(currentUser.id)))refresh();
        },60000);
        const markActive=()=>{lastActiveAtRef.current=Date.now();};
        const timer=setInterval(()=>{
            if(document.hidden)return;
            if((currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length))){performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true});return;}
            if(Date.now()-lastActiveAtRef.current<HEARTBEAT_IDLE_LIMIT&&Date.now()-lastHeartbeatAtRef.current>=HEARTBEAT_IDLE_LIMIT)performGlobalSync({pullProgress:true,heartbeat:true});
        },5*60*1000);
        const flushOnLeave=()=>{if((currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length)))performGlobalSync({includeProgress:true,includeStats:true,heartbeat:false,keepalive:true});};
        const visibility=()=>{if(document.hidden)flushOnLeave();else refresh();};
        window.addEventListener('pointerdown',markActive,{passive:true});
        window.addEventListener('keydown',markActive,{passive:true});
        window.addEventListener('focus',refresh);
        window.addEventListener('online',refresh);
        window.addEventListener('qbank:cloud-sync-ready',refresh);
        window.addEventListener('pagehide',flushOnLeave);
        document.addEventListener('visibilitychange',visibility);
        scheduleProgressSync();
        return ()=>{
            clearInterval(timer);clearInterval(recoveryTimer);clearTimeout(syncTimerRef.current);
            window.removeEventListener('pointerdown',markActive);window.removeEventListener('keydown',markActive);
            window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);
            window.removeEventListener('qbank:cloud-sync-ready',refresh);
            window.removeEventListener('pagehide',flushOnLeave);document.removeEventListener('visibilitychange',visibility);
        };
    },[currentUser?.id,currentUser?.privacy?.cloudSync,currentUser?.privacy?.shareStats,hydrated,journalReady]);
    // ==========================================
    // 🚀 优化逻辑 3: 互动内容批量滑窗加载 + 2小时持久化缓存
    // ==========================================
    const isCustomQuestionId = (questionId) => String(questionId || '').startsWith('custom_');
    // Public discussions are retired; question details now use only bank explanations.
    const loadQuestionThread = async () => {};
    // 搜索功能状态
    const [searchKeyword, setSearchKeyword] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [searchFilters, setSearchFilters] = useState({
        lectureId: 0,
        type: 'all',
        includeAnswered: true,
        includeUnanswered: true,
        onlyFavorites: false
    });
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    // --- 数据加载工具 ---
    const MAX_EXCEL_FILE_SIZE = 5 * 1024 * 1024;
    const EXCEL_PARSE_TIMEOUT = 10000;
    const safeParseXLSX = async (data) => {
        if (data.byteLength > MAX_EXCEL_FILE_SIZE) {
            throw new Error(`File too large: ${data.byteLength} bytes (max: ${MAX_EXCEL_FILE_SIZE})`);
        }
        const XLSX = await import('xlsx');
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                reject(new Error('Excel parsing timeout - possible ReDoS attack'));
            }, EXCEL_PARSE_TIMEOUT);
            try {
                const workbook = XLSX.read(data, {type: 'array'});
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const rawData = XLSX.utils.sheet_to_json(worksheet, {header: 1});
                clearTimeout(timeoutId);
                resolve(rawData);
            } catch (error) {
                clearTimeout(timeoutId);
                reject(error);
            }
        });
    };
    const fetchLectureArrayBuffer = async (lecture) => {
        // 直接读取同源本地 public 目录，几十毫秒内极速完成，抛弃外部 GitHub 和云存储链接
        const urls = [`/${encodeURIComponent(lecture.file)}`];
        const errors = [];
        for (const url of urls) {
            if (!url) continue;
            try {
                const res = await fetch(url);
                if (!res.ok) {
                    errors.push(`HTTP ${res.status}`);
                    continue;
                }
                const arrayBuffer = await res.arrayBuffer();
                return new Uint8Array(arrayBuffer);
            } catch (e) {
                errors.push(e.message);
            }
        }
        return Promise.reject(new Error(`所有本地题库源均不可用: ${errors.join(' | ')}`));
    };
    useEffect(() => {
        // 版本检测独立于课程页面与登录状态，登录及同步返回的版本仍可复用。
        if (apiLimitReached) return;
        const checkVersion = async () => {
            if (document.hidden || navigator.onLine === false || versionRequestRef.current || !needsVersionCheck()) return;
            if (Date.now() - lastVersionAttemptRef.current < 60 * 1000) return;
            lastVersionAttemptRef.current = Date.now();
            versionRequestRef.current = true;
            try {
                const res = await api.getSystemConfig('app_version');
                applyRemoteVersion(res);
            } catch (e) {
                console.warn('[Version Check] 检查更新跳过:', e.message);
            } finally {
                versionRequestRef.current = false;
            }
        };
        const timer = setTimeout(checkVersion, 3000);
        const interval = setInterval(checkVersion, 5 * 60 * 1000);
        window.addEventListener('focus', checkVersion);
        window.addEventListener('online', checkVersion);
        document.addEventListener('visibilitychange', checkVersion);
        return () => {
            clearTimeout(timer);
            clearInterval(interval);
            window.removeEventListener('focus', checkVersion);
            window.removeEventListener('online', checkVersion);
            document.removeEventListener('visibilitychange', checkVersion);
        };
    }, [apiLimitReached]);
    // --- Hooks (本地数据加载) ---
    useEffect(() => {
        let cancelled=false;
        setHydrationError(false);
        setHydrationProgress({percent:0,detail:'正在连接本地数据库…'});
        const loadLocal = async () => {
            try {
                const recordLabels={
                    app_brushedIds:'已刷题记录',
                    app_memorizedIds:'已背诵记录',
                    app_masteredIds:'已掌握记录',
                    app_correctStreaks:'连续答对次数',
                    app_wrongIds:'错题记录',
                    app_favoriteIds:'收藏记录',
                    app_history:'答题历史',
                    app_custom_notes:'个人笔记',
                    custom_subjects_list:'自定义题库列表'
                };
                const snapshot = await readStudySnapshot({
                    app_brushedIds: [], app_memorizedIds: [], app_masteredIds: [],
                    app_correctStreaks: {}, app_wrongIds: [], app_favoriteIds: [],
                    app_history: [], app_custom_notes: {}, custom_subjects_list: [],
                }, {
                    readIndexed: key => localforage.getItem(key),
                    readLegacy: key => localStorage.getItem(key),
                }, ({key,completed,total}) => {
                    if(cancelled)return;
                    setHydrationProgress({
                        percent:Math.round((completed/Math.max(total,1))*68),
                        detail:`正在读取${recordLabels[key]||'学习数据'}（${completed}/${total}）`
                    });
                });
                if(cancelled)return;
                setHydrationProgress({percent:70,detail:'正在恢复答题记录、错题与收藏状态…'});
                setBrushedIds(normalizeSet(snapshot.app_brushedIds));
                setMemorizedIds(normalizeSet(snapshot.app_memorizedIds));
                setMasteredIds(normalizeSet(snapshot.app_masteredIds));
                setCorrectStreaks(normalizeCorrectStreaks(snapshot.app_correctStreaks));
                setWrongIds(normalizeSet(snapshot.app_wrongIds));
                setFavoriteIds(normalizeSet(snapshot.app_favoriteIds));
                setHistory(migrateHanziHistory(snapshot.app_history));
                setCustomNotes(migrateHanziNotes(snapshot.app_custom_notes));
                setHydrationProgress({percent:76,detail:'正在恢复上次答题位置…'});
                const migratedSess = await migrateLegacyLastSession();
                if(cancelled)return;
                if (migratedSess?.subjectId) {
                    loadedSessionSubjectsRef.current.add(migratedSess.subjectId);
                    setLastSessions(prev => (
                        mutatedSessionSubjectsRef.current.has(migratedSess.subjectId)
                            ? prev
                            : { ...prev, [migratedSess.subjectId]: migratedSess }
                    ));
                }
                const customSubs = normalizeCustomSubjects(snapshot.custom_subjects_list);
                setCustomSubjects(customSubs);

                // 补全遗留自定义题库的题量，并逐项反馈实际读取进度。
                const counts = {};
                let hasChanges = false;
                if(customSubs.length===0){
                    setHydrationProgress({percent:94,detail:'正在准备题库列表…'});
                }
                for (let index=0;index<customSubs.length;index++) {
                    const s=customSubs[index];
                    if(cancelled)return;
                    setHydrationProgress({
                        percent:82+Math.round(((index+1)/customSubs.length)*12),
                        detail:`正在检查自定义题库：${s.name||s.shortName||s.id}（${index+1}/${customSubs.length}）`
                    });
                    if (s && s.id) {
                        if (s.questionCount) {
                            counts[s.id] = s.questionCount;
                        } else {
                            try {
                                const data = await localforage.getItem(getBankCacheKey(s.id));
                                if (data) {
                                    const total = Object.values(data).flat().length;
                                    counts[s.id] = total;
                                    s.questionCount = total;
                                    hasChanges = true;
                                }
                            } catch (err) {
                                console.warn('Failed to load count for custom subject:', s.id, err);
                            }
                        }
                    }
                }
                if(cancelled)return;
                setCustomSubjectCounts(counts);
                if (hasChanges) {
                    setHydrationProgress({percent:97,detail:'正在保存自定义题库信息…'});
                    await safeSet('custom_subjects_list', customSubs);
                    setCustomSubjects([...customSubs]);
                }

                if(!cancelled){
                    setHydrationProgress({percent:100,detail:'本地学习数据已恢复'});
                    setHydrated(true);
                }
            } catch (e) {
                console.error('本地学习记录读取失败，已停止写入和同步',e);
                if(!cancelled)setHydrationError(true);
            }
        };
        loadLocal();
        return ()=>{cancelled=true;};
    }, [hydrationAttempt]);
    const handleDeleteCustomSubject = async (e, subjectId) => {
        e.stopPropagation();
        if (!confirm("确定要删除该自定义学科吗？此操作不可恢复，且该学科的本地刷题进度也会被清除。")) return;
        const updated = customSubjects.filter(s => s.id !== subjectId);
        setCustomSubjects(updated);
        await safeSet('custom_subjects_list', normalizeCustomSubjects(updated));
        await localforage.removeItem(getBankCacheKey(subjectId)).catch(console.warn);
        await localforage.removeItem(getBankCacheVersionKey(subjectId)).catch(console.warn);
        try {
            localStorage.removeItem(getBankCacheKey(subjectId));
            localStorage.removeItem(getBankCacheVersionKey(subjectId));
        } catch {
            // 忽略 localStorage 清理异常
        }
        
        // 物理清理本地进度中该学科的题目
        const updatedBrushed = new Set(Array.from(brushedIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedMemorized = new Set(Array.from(memorizedIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedMastered = new Set(Array.from(masteredIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedWrong = new Set(Array.from(wrongIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedFavorite = new Set(Array.from(favoriteIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedHistory = history.filter(h => h && h.questionId && !h.questionId.startsWith(subjectId));
        setBrushedIds(updatedBrushed);
        setMemorizedIds(updatedMemorized);
        setMasteredIds(updatedMastered);
        setCorrectStreaks(prev => {
            const next = {};
            for (const [qid, count] of Object.entries(prev)) {
                if (qid && !qid.startsWith(subjectId)) next[qid] = count;
            }
            return next;
        });
        setWrongIds(updatedWrong);
        setFavoriteIds(updatedFavorite);
        setHistory(updatedHistory);
        setSubjectLastSession(subjectId, null);

        if (selectedSubject === subjectId) {
            setSelectedSubject(null);
            setAllQuestionBank({});
            setBankStatus('idle');
        }
    };
    // 私有题库的题干与选项不得进入本地历史记录；清理旧版本可能留下的明文。
    useEffect(()=>{
        if(!hydrated)return;
        setHistory(previous=>{
            let changed=false;
            const next=previous.map(item=>{
                const safe=sanitizePrivateHistoryEntry(item);
                if(safe!==item)changed=true;
                return safe;
            });
            return changed?next:previous;
        });
    },[hydrated]);
    // 答案修订后，只清理依赖旧答案的状态；收藏、已刷记录和历史继续保留。
    const privateAnswerRevisionChecksRef=useRef(new Set());
    useEffect(()=>{
        if(!hydrated||!journalReady||!currentUser?.id||!activePrivateBankSummary||bankStatus!=='ready')return;
        if(currentUser?.privacy?.cloudSync&&initialReadUidRef.current!==String(currentUser.id))return;
        const bankId=activePrivateBankSummary.bankId;
        const version=Math.max(1,Number(activePrivateBankSummary.version)||Number(currentSubject?.version)||1);
        const uid=String(currentUser.id);
        const checkKey=uid+':'+bankId+':'+version;
        if(privateAnswerRevisionChecksRef.current.has(checkKey))return;
        privateAnswerRevisionChecksRef.current.add(checkKey);
        let cancelled=false;
        (async()=>{
            const storageKey='private_bank_answer_revision_seen_v1:'+uid+':'+bankId;
            const seenVersion=Math.max(1,Number(await safeGet(storageKey,1))||1);
            if(cancelled)return;
            const {resetWrongIds,resetMasteryIds,resetMemorizedIds}=getPrivateBankAnswerRevisionResets(
                activePrivateBankSummary.questions,
                history,
                seenVersion
            );
            const keepUnchanged=ids=>previous=>new Set([...previous].filter(id=>!ids.has(id)));
            if(resetWrongIds.size)setWrongIds(keepUnchanged(resetWrongIds));
            if(resetMasteryIds.size){
                setMasteredIds(keepUnchanged(resetMasteryIds));
                setCorrectStreaks(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>!resetMasteryIds.has(id))));
            }
            if(resetMemorizedIds.size)setMemorizedIds(keepUnchanged(resetMemorizedIds));
            await safeSet(storageKey,version);
        })().catch(error=>console.warn('私有题库答案修订进度迁移失败',error));
        return ()=>{
            cancelled=true;
            privateAnswerRevisionChecksRef.current.delete(checkKey);
        };
    },[hydrated,journalReady,currentUser?.id,currentUser?.privacy?.cloudSync,selectedSubject,currentSubject?.version,activePrivateBankSummary,bankStatus,history,syncStatus]);
    // 去重题目的旧 ID 会作为密文别名随题库下发；云同步读取完成后，将所有用户的旧进度并入保留题目。
    useEffect(()=>{
        const aliases=activePrivateBankSummary?.questionAliases;
        if(!hydrated||!journalReady||!currentUser?.id||!activePrivateBankSummary||bankStatus!=='ready'||!Array.isArray(aliases)||!aliases.length)return;
        if(currentUser?.privacy?.cloudSync&&initialReadUidRef.current!==String(currentUser.id))return;
        // Do not permanently mark a bank/version as migrated: cloud sync may
        // restore older-device progress later. Re-run only while legacy IDs exist.
        const hasLegacyProgress=aliases.some(alias=>
            brushedIds.has(alias.fromId)||memorizedIds.has(alias.fromId)||masteredIds.has(alias.fromId)
            ||wrongIds.has(alias.fromId)||favoriteIds.has(alias.fromId)
            ||Object.prototype.hasOwnProperty.call(correctStreaks,alias.fromId)
            ||Object.prototype.hasOwnProperty.call(answerResults,alias.fromId)
            ||history.some(item=>item?.questionId===alias.fromId)
        );
        if(!hasLegacyProgress)return;
        try{
            const migrated=migratePrivateBankProgressAliases({
                brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,correctStreaks,history
            },aliases);
            setBrushedIds(migrated.brushedIds);
            setMemorizedIds(migrated.memorizedIds);
            setMasteredIds(migrated.masteredIds);
            setWrongIds(migrated.wrongIds);
            setFavoriteIds(migrated.favoriteIds);
            setCorrectStreaks(migrated.correctStreaks);
            setHistory(migrated.history);
            setAnswerResults(previous=>{
                let next=previous;
                for(const alias of aliases){
                    if(!Object.prototype.hasOwnProperty.call(previous,alias.fromId))continue;
                    if(next===previous)next={...previous};
                    if(next[alias.toId]===undefined)next[alias.toId]=next[alias.fromId];
                    delete next[alias.fromId];
                }
                return next;
            });
        }catch(error){
            console.warn('私有题库重复题进度合并失败',error);
        }
    },[hydrated,journalReady,currentUser?.id,currentUser?.privacy?.cloudSync,activePrivateBankSummary,bankStatus,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,correctStreaks,history,answerResults,syncStatus]);
    // 保存本地数据 (Hooks)
    useEffect(() => {
        if (hydrated) safeSet('app_brushedIds', Array.from(brushedIds));
    }, [brushedIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_memorizedIds', Array.from(memorizedIds));
    }, [memorizedIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_masteredIds', Array.from(masteredIds));
    }, [masteredIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_correctStreaks', correctStreaks);
    }, [correctStreaks, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_wrongIds', Array.from(wrongIds));
    }, [wrongIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_favoriteIds', Array.from(favoriteIds));
    }, [favoriteIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_history', history.map(sanitizePrivateHistoryEntry));
    }, [history, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_custom_notes', customNotes);
    }, [customNotes, hydrated]);
    useEffect(() => {
        if (!hydrated || !selectedSubject || selectedSubject.startsWith('private-') || selectedSubject.startsWith('trial-')) return;
        if (loadedSessionSubjectsRef.current.has(selectedSubject)) return;
        let cancelled = false;
        const targetSubjectId = selectedSubject;
        loadSubjectLastSession(targetSubjectId)
            .then((sess) => {
                if (cancelled || mutatedSessionSubjectsRef.current.has(targetSubjectId)) return;
                loadedSessionSubjectsRef.current.add(targetSubjectId);
                if (sess) {
                    setLastSessions(prev => ({ ...prev, [targetSubjectId]: sess }));
                }
            })
            .catch(console.error);
        return () => {
            cancelled = true;
        };
    }, [selectedSubject, hydrated]);
    useEffect(() => {
        if (!hydrated) return;
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        if (!targetSubjectId || (String(targetSubjectId).startsWith('private-')&&!activePrivateBankSummary)) return;
        if (!shouldPersistSession({ mode: currentMode, questions, currentIndex, answerResults })) return;
        cancelSessionSaveRef.current?.();
        const snapshot = {
            subjectId: targetSubjectId,
            mode: currentMode,
            questions,
            currentIndex,
            quizConfig,
            answerResults,
            selectedByQuestion,
            fillInputsByQuestion,
            updatedAt: Date.now()
        };
        const cancel = scheduleSessionSave(() => setSubjectLastSession(targetSubjectId, snapshot));
        cancelSessionSaveRef.current = cancel;
        return () => {
            cancel();
            cancelSessionSaveRef.current = null;
        };
    }, [hydrated, selectedSubject, currentMode, questions, currentIndex, quizConfig, answerResults, selectedByQuestion, fillInputsByQuestion,activePrivateBankSummary,currentUser?.id,currentSubject?.version]);
    // 迁移旧缓存 (to subject-specific keys)
    useEffect(() => {
        (async () => {
            try {
                const oldKeys = ['hf_question_bank', 'hf_bank_version'];
                for (const k of oldKeys) {
                    const val = await localforage.getItem(k);
                    if (val) {
                        if (k === 'hf_question_bank' && typeof val === 'object') {
                            const newKey = getBankCacheKey('innovation');
                            const existing = await safeGet(newKey);
                            if (!existing) {
                                await safeSet(newKey, Object.fromEntries(Object.entries(val).map(([id,items])=>[id,Array.isArray(items)?items.map(withInnovationReview):items])));
                                await safeSet(getBankCacheVersionKey('innovation'), 0);
                            }
                        }
                        await localforage.removeItem(k).catch(() => {});
                        try {
                            localStorage.removeItem(k);
                        } catch {
                            // 忽略 localStorage 清理异常
                        }
                    }
                }
            } catch (err) {
                console.warn('Migration step failed', err);
            }
        })();
    }, []);
    // 加载题库 (subject-aware)
    useEffect(() => {
        if (!selectedSubject) return;
        let cancelled=false;
        const subject = trialSubject?.id===selectedSubject?trialSubject:getSubjectById(allSubjects, selectedSubject);
        if (!subject || (subject.privateBank && !currentUser?.id && !subject.trialOnly)) return;
        if(subject.trialOnly){
            setBankStatus('loading');setBankProgress('正在准备固定试用题…');setBankPercent(55);setBankProgressIndeterminate(true);
            setAllQuestionBank(subject.questionBank||{});
            setErrorMsg(null);setBankStatus('ready');setBankProgress('固定试用题已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
            return ()=>{cancelled=true;};
        }
        const cacheKey = subject.privateBank ? null : getBankCacheKey(selectedSubject);
        const cacheVerKey = subject.privateBank ? null : getBankCacheVersionKey(selectedSubject);
        const isValidBank = (bank) => {
            if (!bank || typeof bank !== 'object') return false;
            const chapters = Object.values(bank);
            if (!chapters.length) return false;
            const firstChapter = chapters[0];
            if (!Array.isArray(firstChapter) || firstChapter.length === 0) return false;
            const item = firstChapter[0];
            return !!(item && typeof item === 'object' && item.id && Array.isArray(item.options));
        };
        const tryRepairBank = (bank) => {
            try {
                const repaired = {};
                Object.keys(bank || {}).forEach(k => {
                    const arr = Array.isArray(bank[k]) ? bank[k] : [];
                    repaired[k] = arr.map((x, i) => ({
                        id: x.id || `L${k}-${i}`,
                        type: x.type || 'single',
                        question: x.question || String(x.q || x.title || ''),
                        options: Array.isArray(x.options) ? x.options : (Array.isArray(x.opts) ? x.opts : []),
                        rawAnswer: Array.isArray(x.rawAnswer) ? x.rawAnswer : (Array.isArray(x.answer) ? x.answer : []),
                        explanation: x.explanation || x.exp || '',
                        ...(Array.isArray(x.memoryKeywords)?{memoryKeywords:x.memoryKeywords}:{}),
                        ...(x.masteryEligible === false ? {masteryEligible:false} : {}),
                        category: x.category || '',
                        lectureId: Number(k)
                    })).filter(q => q.question && q.options && q.options.length > 0);
                });
                return repaired;
            } catch {
                return null;
            }
        };
        const setBankStep=(percent,message)=>{
            if(cancelled)return;
            setBankPercent(percent);
            setBankProgress(message);
            setBankProgressIndeterminate(true);
        };
        const downloads=new AbortController();
        const fetchBankJson=async(url,label)=>{
            if(cancelled)return null;
            setBankStep(12,`正在下载${label}文件…`);
            const response=await fetch(url,{cache:'no-cache',signal:downloads.signal});
            if(cancelled)return null;
            if(!response.ok)throw new Error(`HTTP ${response.status}`);
            setBankStep(58,`文件已下载，正在解析${label}…`);
            const data=await response.json();
            if(cancelled)return null;
            return data;
        };
        const loadBankData = async () => {
            await new Promise(r => setTimeout(r, 100));
            if (cancelled) return;
            setBankStatus('loading');
            setBankPercent(3);
            setBankProgressIndeterminate(true);
            try {
                setBankStep(4,subject.privateBank?'正在准备本次临时解密会话…':'正在检查本地题库缓存…');
                // 内置题库先读版本，跳过过期正文的反序列化。自建题库没有版本门槛。
                const cachedVer = subject.privateBank || subject.isCustom ? null : await safeGet(cacheVerKey);
                if (cancelled) return;
                const readBody = !subject.privateBank && (subject.isCustom || Number(cachedVer) === BANK_CACHE_VERSION);
                const cachedBank = readBody ? await safeGet(cacheKey) : null;
                if (cancelled) return;
                
                if (subject.isCustom) {
                    if (cachedBank && isValidBank(cachedBank)) {
                        const upgraded=enrichCustomBank(cachedBank);
                        if (cancelled) return;
                        setAllQuestionBank(upgraded);
                        if(upgraded!==cachedBank)await safeSet(cacheKey,upgraded);
                        if (cancelled) return;
                        setBankStatus('ready');
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    }
                    if (subject.questionBank && isValidBank(subject.questionBank)) {
                        const upgraded=enrichCustomBank(subject.questionBank);
                        if (cancelled) return;
                        setAllQuestionBank(upgraded);
                        setBankStatus('ready');
                        await safeSet(cacheKey, upgraded);
                        if (cancelled) return;
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    }
                    throw new Error("自定义题库本地缓存为空或已损坏，请重新上传。");
                }
                
                if (subject.privateBank) {
                    let worker=null;
                    try {
                        setBankStep(16,'正在优先检查本机离线授权…');
                        worker=createPrivateBankWorker(subject.bankId);
                        let summary=null,bankMetadata=null,offlineLeaseExpiresAt=null,offlineStatus=null,usedOffline=false;
                        try{
                            const offline=await worker.loadOffline(currentUser?.id);
                            summary=offline.summary;
                            bankMetadata=offline.bank;
                            offlineLeaseExpiresAt=offline.leaseExpiresAt;
                            usedOffline=true;
                        }catch{
                            if(cancelled){worker.dispose();return;}
                            setBankStep(24,'本机没有有效离线授权，正在联网获取题库…');
                            const session=await worker.createReadSession(currentUser?.id);
                            if(cancelled){worker.dispose();return;}
                            let response;
                            try{
                                response=await api.getPrivateBankSession(subject.bankId,{
                                    sessionId:session.sessionId,
                                    clientPublicKey:session.clientPublicKey,
                                    ...(session.deviceId?{deviceId:session.deviceId}:{})
                                });
                                if(!response){
                                    const authError=new Error('登录状态已失效，请联网重新登录后再访问私有题库');
                                    authError.status=401;
                                    throw authError;
                                }
                            }catch(error){
                                if([403,404].includes(Number(error?.status))){
                                    await worker.clearOffline(currentUser?.id).catch(()=>{});
                                }
                                throw error;
                            }
                            if(cancelled){worker.dispose();return;}
                            setBankStep(76,'正在独立 Worker 中解密题库并保存加密离线副本…');
                            summary=await worker.load(response);
                            offlineStatus=await worker.getOfflineStatus();
                            bankMetadata=response.bank;
                            if(!summary?.questionCount)throw new Error('题库内容为空');
                        }
                        if(!summary?.questionCount)throw new Error('题库内容为空');
                        if(cancelled){worker.dispose();return;}
                        const previous=privateBankWorkerRef.current;
                        privateBankWorkerRef.current=worker;setPrivateBankProvider(worker);setPrivateBankSummary(summary);
                        if(previous&&previous!==worker)previous.dispose();
                        addPrivateSubject({...bankMetadata,lectures:summary.chapters.map(ch=>({id:ch.id,name:ch.name}))});
                        setAllQuestionBank({});setBankStatus('ready');
                        setPrivateBankAccessMode(usedOffline
                            ?{mode:'offline',offlineReady:true,expiresAt:offlineLeaseExpiresAt,checking:true}
                            :{mode:'online',offlineReady:Boolean(offlineStatus?.offlineReady),expiresAt:offlineStatus?.expiresAt});
                        setBankProgress(usedOffline
                            ?'离线题库已就绪，正在后台检查在线授权…'
                            :'私有题库已就绪（完整明文仅驻留独立 Worker）');
                        setBankPercent(100);setBankProgressIndeterminate(false);

                        // 离线副本有效时先进入题库，再以轻量请求静默续期；网络失败不影响当前练习。
                        if(usedOffline){
                            const isCurrentWorker=()=>!cancelled&&selectedSubjectRef.current===selectedSubject&&privateBankWorkerRef.current===worker;
                            void (async()=>{
                                try{
                                    const device=await worker.getOfflineDeviceInfo(currentUser?.id);
                                    if(!isCurrentWorker())return;
                                    const result=await api.refreshPrivateBankOfflineLease(subject.bankId,device);
                                    if(!isCurrentWorker())return;
                                    const refreshed=await worker.refreshOfflineLease({
                                        userId:currentUser?.id,
                                        version:result.version,
                                        offlineLease:result.offlineLease
                                    });
                                    if(!isCurrentWorker())return;
                                    if(refreshed.versionChanged){
                                        await worker.clearOffline(currentUser?.id).catch(()=>{});
                                        if(!isCurrentWorker())return;
                                        setPrivateBankAccessMode({
                                            mode:'offline',offlineReady:false,expiresAt:offlineLeaseExpiresAt,
                                            versionChanged:true,checking:false
                                        });
                                        setBankProgress('题库已有新版本，当前练习不受影响；下次进入需联网更新');
                                    }else if(refreshed.offlineReady){
                                        setPrivateBankAccessMode({mode:'online',offlineReady:true,expiresAt:refreshed.expiresAt});
                                        setBankProgress('私有题库已就绪（在线授权已在后台续期）');
                                    }else{
                                        setPrivateBankAccessMode(previous=>previous?.mode==='offline'?{...previous,checking:false}:previous);
                                    }
                                }catch(error){
                                    const status=Number(error?.status)||0;
                                    if(status===403||status===404){
                                        await worker.clearOffline(currentUser?.id).catch(()=>{});
                                        if(!isCurrentWorker())return;
                                        setPrivateBankAccessMode({
                                            mode:'offline',offlineReady:false,expiresAt:offlineLeaseExpiresAt,
                                            serverAccessRevoked:true,checking:false
                                        });
                                        setBankProgress('当前练习继续可用 · 服务器授权已失效，下次进入需重新联网授权');
                                        return;
                                    }
                                    if(!isCurrentWorker())return;
                                    setPrivateBankAccessMode(previous=>previous?.mode==='offline'?{...previous,checking:false}:previous);
                                    console.warn('私有题库后台授权检查失败，继续使用本机有效离线授权',error?.message||error);
                                }
                            })();
                        }
                    }catch(error){
                        worker?.dispose();if(privateBankWorkerRef.current===worker)privateBankWorkerRef.current=null;
                        if(cancelled)return;
                        setPrivateBankProvider(null);setPrivateBankSummary(null);setPrivateBankAccessMode(null);setBankStatus('error');
                        setErrorMsg('私有题库加载失败：'+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'innovation') {
                    try {
                        const hasCurrentCache=Number(cachedVer)===BANK_CACHE_VERSION&&isInnovationBank(stripSupplementRows(cachedBank))&&completeSupplements(cachedBank,subject);
                        let parsed=cachedBank;
                        if(!hasCurrentCache){
                            setBankStep(12,'正在下载并解析创新创业题库文件…');
                            const base=await loadInnovationBank({cache:'no-cache',signal:downloads.signal});
                            if (cancelled) return;
                            setBankStep(76,'正在合并增量题目与记忆关键词…');
                            parsed=await loadBankSupplements(base,subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                            if (cancelled) return;
                        }
                        setAllQuestionBank(parsed);
                        if(!hasCurrentCache){
                            setBankStep(94,'正在保存题库到本地缓存…');
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                        }
                        setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                    } catch (error) {
                        if (cancelled) return;
                        setBankStatus('error');setErrorMsg('创新创业题库加载失败: '+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                const relicsRows = subject.id === RELICS_SUBJECT_ID && cachedBank ? stripSupplementRows(cachedBank)?.[1] : null;
                if (cachedBank && completeSupplements(cachedBank,subject) && (subject.id !== RELICS_SUBJECT_ID || (Array.isArray(relicsRows) && relicsRows.length===255 && relicsRows.every(q=>Array.isArray(q.memoryKeywords)&&q.memoryKeywords.length>0)))) {
                    if (isValidBank(cachedBank)) {
                        setAllQuestionBank(cachedBank);
                        setBankStatus('ready');
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    } else {
                        const repaired = tryRepairBank(cachedBank);
                        if (repaired && isValidBank(repaired)) {
                            setAllQuestionBank(repaired);
                            setBankStatus('ready');
                            await safeSet(cacheKey, repaired);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankProgress('题库已就绪');
                            setBankPercent(100);
                            return;
                        }
                    }
                }
                if (subject.communityBank || subject.smartAcademySlug || subject.courseQuizBank || subject.microfilmBank) {
                    try {
                        const rawJson=await fetchBankJson('/'+subject.file+'?revision='+BANK_CACHE_VERSION,'题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目、章节与记忆关键词…');
                        const parsed=await loadBankSupplements((subject.communityBank?parseCommunityBank:subject.microfilmBank?parseMicrofilmBank:subject.courseQuizBank?parseCourseQuizBank:parseSmartAcademyBank)(rawJson,subject),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if(!Object.values(parsed).flat().length)throw new Error('解析结果为空');
                        setBankStep(94,'正在保存题库到本地缓存…');
                        setAllQuestionBank(parsed);
                        await safeSet(cacheKey,parsed);
                        if (cancelled) return;
                        await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                        if (cancelled) return;
                        setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                    } catch(error) {
                        if (cancelled) return;
                        setBankStatus('error');setErrorMsg('题库加载失败: '+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'maogai') {
                    try {
                        const rawJson=await fetchBankJson('/maogai_full.json?revision='+BANK_CACHE_VERSION,'毛概题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseMaogaiJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('毛概题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("毛概题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'hgdmy-maogai') {
                    try {
                        const rawJson=await fetchBankJson('/hgdmy-maogai.json?revision='+BANK_CACHE_VERSION,'马院毛概题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseHgdmyMaogaiJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('马院毛概题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("马院毛概题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'english-culture') {
                    try {
                        const rawJson=await fetchBankJson('/english-culture.json?revision='+BANK_CACHE_VERSION,'英语国家社会与文化题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseEnglishCultureJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('英语国家社会与文化题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("英语国家社会与文化题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === RELICS_SUBJECT_ID) {
                    try {
                        const rawJson=await fetchBankJson('/cultural-relics.json?revision='+BANK_CACHE_VERSION,'文物精品与中华文明题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseCulturalRelicsJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('文物精品与中华文明题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("文物精品与中华文明题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                const lectures = (subject.lectures || LECTURES).filter(l=>l.file);
                const total = lectures.length;
                const newBank = {};
                let loaded = 0;
                setBankPercent(0);
                setBankProgressIndeterminate(false);
                const loadPromises = lectures.map(async (lecture) => {
                    try {
                        const data = await fetchLectureArrayBuffer(lecture);
                        if (cancelled) return;
                        const rawData = await safeParseXLSX(data);
                        if (cancelled) return;
                        let parsed = [];
                        if (lecture.id === 99) {
                            parsed = parseOldFormatData(rawData, lecture.id, lecture.name);
                        } else {
                            parsed = parseExcelData(rawData, lecture.id, lecture.name);
                        }
                        if (parsed.length > 0) {
                            newBank[lecture.id] = parsed;
                        }
                    } catch (error) {
                        console.warn(`Load failed: ${lecture.file}`, error);
                    } finally {
                        loaded++;
                        if (!cancelled) {
                            setBankPercent(Math.round((loaded / Math.max(total,1)) * 78));
                            setBankProgress(`正在读取章节文件 (${loaded}/${total})…`);
                        }
                    }
                });
                setBankProgress(`正在读取章节文件 (0/${total})…`);
                await Promise.all(loadPromises);
                if (cancelled) return;
                if (Object.keys(newBank).length > 0) {
                    setBankStep(84,'章节文件已读取，正在合并增量题目与记忆关键词…');
                    const combined=await loadBankSupplements(newBank,subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                    if (cancelled) return;
                    setBankStep(95,'正在保存题库到本地缓存…');
                    setAllQuestionBank(combined);
                    await safeSet(cacheKey, combined);
                    if (cancelled) return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if (cancelled) return;
                    setBankStatus('ready');
                    setBankProgress('题库已就绪');
                    setBankPercent(100);
                    setBankProgressIndeterminate(false);
                } else {
                    setBankStatus('error');
                    setErrorMsg("无法加载任何题库，请检查网络连接");
                    setBankPercent(0);
                    setBankProgressIndeterminate(false);
                }
            } catch (error) {
                if (cancelled) return;
                setBankStatus('error');
                setErrorMsg("题库初始化失败: " + error.message);
                setBankPercent(0);
                setBankProgressIndeterminate(false);
            }
        };
        loadBankData();
        return ()=>{cancelled=true;downloads.abort();};
    }, [selectedSubject, currentUser?.id, trialSubject]);
    // 消息提示清除
    useEffect(() => {
        if (syncMsg) {
            const timer = setTimeout(() => {
                setSyncMsg("");
                setSyncStatus(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [syncMsg]);
    const refreshBankFromServer = async () => {
        if (!selectedSubject) return;
        const requestedSubjectId=selectedSubject;
        const subject = getSubjectById(allSubjects, selectedSubject);
        if (!subject || (subject.privateBank && !currentUser?.id)) return;
        const cacheKey = subject.privateBank ? null : getBankCacheKey(selectedSubject);
        const cacheVerKey = subject.privateBank ? null : getBankCacheVersionKey(selectedSubject);
        if (subject.isCustom) return; // 自定义学科纯离线，不需要强制从网络更新
        setBankStatus('loading');
        setBankProgress('正在强制更新题库文件…');
        setBankPercent(0);
        setBankProgressIndeterminate(true);
        if(subject.privateBank){
            let nextWorker=null;
            try{
                nextWorker=createPrivateBankWorker(subject.bankId);
                const session=await nextWorker.createReadSession(currentUser?.id);
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                const response=await api.getPrivateBankSession(subject.bankId,{
                    sessionId:session.sessionId,
                    clientPublicKey:session.clientPublicKey,
                    ...(session.deviceId?{deviceId:session.deviceId}:{})
                });
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                setBankPercent(76);setBankProgress('正在独立 Worker 中重新解密完整题库…');setBankProgressIndeterminate(true);
                const summary=await nextWorker.load(response);
                const offlineStatus=await nextWorker.getOfflineStatus();
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                if(!summary?.questionCount)throw new Error('题库内容为空');
                const previous=privateBankWorkerRef.current;
                privateBankWorkerRef.current=nextWorker;setPrivateBankProvider(nextWorker);setPrivateBankSummary(summary);setAllQuestionBank({});
                if(previous&&previous!==nextWorker)previous.dispose();
                addPrivateSubject({...response.bank,lectures:summary.chapters.map(ch=>({id:ch.id,name:ch.name}))});
                setBankStatus('ready');setPrivateBankAccessMode({mode:'online',offlineReady:Boolean(offlineStatus?.offlineReady),expiresAt:offlineStatus?.expiresAt});setBankProgress('私有题库已更新（完整明文仅驻留独立 Worker）');setBankPercent(100);setBankProgressIndeterminate(false);
            }catch(error){
                nextWorker?.dispose();
                if(selectedSubjectRef.current!==requestedSubjectId)return;
                setBankStatus('error');setErrorMsg('私有题库更新失败：'+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
            }
            return;
        }
        setBankPercent(0);
        setBankProgressIndeterminate(true);
        const isStale=()=>selectedSubjectRef.current!==requestedSubjectId;
        if (subject.id === 'innovation') {
            try {
                const parsed = await loadBankSupplements(await loadInnovationBank({cache:'reload'}),subject,BANK_CACHE_VERSION,'reload');
                if(isStale())return;
                setAllQuestionBank(parsed);
                await safeSet(cacheKey,parsed);
                if(isStale())return;
                await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                if(isStale())return;
                setBankStatus('ready');setBankProgress('题库已更新');setBankPercent(100);
            } catch(error) {
                if(isStale())return;
                setBankStatus('error');setErrorMsg('创新创业题库更新失败: '+error.message);setBankPercent(0);
            }
            return;
        }
        if (subject.communityBank || subject.smartAcademySlug || subject.courseQuizBank || subject.microfilmBank) {
            try {
                const res=await fetch('/'+subject.file+'?revision='+BANK_CACHE_VERSION,{cache:'reload'});
                if(isStale())return;
                if(!res.ok)throw new Error(`HTTP ${res.status}`);
                const parsed=await loadBankSupplements((subject.communityBank?parseCommunityBank:subject.microfilmBank?parseMicrofilmBank:subject.courseQuizBank?parseCourseQuizBank:parseSmartAcademyBank)(await res.json(),subject),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if(!Object.values(parsed).flat().length)throw new Error('解析结果为空');
                setAllQuestionBank(parsed);
                await safeSet(cacheKey,parsed);
                if(isStale())return;
                await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                if(isStale())return;
                setBankStatus('ready');setBankProgress('题库已更新');setBankPercent(100);
            } catch(error) {
                if(isStale())return;
                setBankStatus('error');setErrorMsg('题库更新失败: '+error.message);setBankPercent(0);
            }
            return;
        }
        if (subject.id === 'maogai') {
            try {
                const url = '/maogai_full.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseMaogaiJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('毛概题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("毛概题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === 'hgdmy-maogai') {
            try {
                const url = '/hgdmy-maogai.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseHgdmyMaogaiJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('马院毛概题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("马院毛概题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === 'english-culture') {
            try {
                const url = '/english-culture.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseEnglishCultureJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('英语国家社会与文化题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("英语国家社会与文化题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === RELICS_SUBJECT_ID) {
            try {
                const url = '/cultural-relics.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseCulturalRelicsJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
                throw new Error('解析结果为空');
            } catch (error) {
                if(isStale())return;
                console.warn('文物精品与中华文明题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("文物精品与中华文明题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        const lectures = (subject.lectures || LECTURES).filter(l=>l.file);
        const total = lectures.length;
        const newBank = {};
        let loaded = 0;
        const loadPromises = lectures.map(async (lecture) => {
            try {
                const data = await fetchLectureArrayBuffer(lecture);
                if(isStale())return;
                const rawData = await safeParseXLSX(data);
                if(isStale())return;
                let parsed = [];
                if (lecture.id === 99) {
                    parsed = parseOldFormatData(rawData, lecture.id, lecture.name);
                } else {
                    parsed = parseExcelData(rawData, lecture.id, lecture.name);
                }
                if (parsed.length > 0) {
                    newBank[lecture.id] = parsed;
                }
            } catch (error) {
                console.warn(`Load failed: ${lecture.file}`, error);
            } finally {
                loaded++;
                if(!isStale()){
                    setBankPercent(Math.round((loaded / total) * 100));
                    setBankProgress(`正在更新题库 (${loaded}/${total})...`);
                }
            }
        });
        setBankProgress(`正在更新题库 (0/${total})...`);
        await Promise.all(loadPromises);
        if(isStale())return;
        if (Object.keys(newBank).length > 0) {
            const combined=await loadBankSupplements(newBank,subject,BANK_CACHE_VERSION);
            if(isStale())return;
            setAllQuestionBank(combined);
            setBankStatus('ready');
            await safeSet(cacheKey, combined);
            if(isStale())return;
            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
            if(isStale())return;
            setBankProgress('题库已更新');
            setBankPercent(100);
        } else {
            setBankStatus('error');
            setErrorMsg('强制更新失败：所有来源均不可用');
            setBankPercent(0);
        }
    };
    const forceUpdateBank = async () => {
        await refreshBankFromServer();
    };
    // ✅ 改动：手动同步 (适配 Cloudflare 后端 secureSync)
    const handleManualSync=async(silent=false)=>{
        if(!currentUser?.privacy?.cloudSync||!journalReady)return;
        if(!silent&&!window.confirm('双向同步全部内置题库的答题状态及最近500条历史记录。自定义题库仍仅保留本地。是否继续？'))return;
        const res=await performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:false,manual:true});
        if(!silent)alert(res?.success?'同步完成：本地与云端已合并；剩余待上传记录将继续同步。':'同步失败，本地记录仍保留。请确认后端已更新并重试。');
    };
    const handleManualRestore=handleManualSync;
    /**
     * 【新增】本地刷题记录导出为 JSON 文件
     */
    const handleExportProgress = async () => {
        try {
            const action = await openSubjectSelectorModal({
                title: '导出类型',
                description: '请选择要导出的内容',
                allowMulti: false,
                options: [
                    {value: 'progress', label: '答题状态'},
                    {value: 'raw_bank', label: '原始题库'},
                    {value: 'bundle', label: '题库+答题状态（一体包）'}
                ],
                defaultValues: ['progress']
            });
            if (!action || !action.length) return;
            const exportType = action[0];
            const chosenSubjects = await openSubjectSelectorModal({
                title: '选择题库',
                description: '支持单选/多选；手机端可滚动勾选',
                allowMulti: true,
                options: allSubjects.map(s => ({value: s.id, label: s.name})),
                defaultValues: selectedSubject ? [selectedSubject] : allSubjects.map(s => s.id)
            });
            if (!chosenSubjects || !chosenSubjects.length) {
                alert("请至少选择一个题库。");
                return;
            }
            const selectedSubjectList=allSubjects.filter(s=>chosenSubjects.includes(s.id));
            const subjectList=selectedSubjectList.filter(s=>!s.privateBank);
            const excludedPrivateBankCount=selectedSubjectList.length-subjectList.length;
            const isAll = chosenSubjects.length === allSubjects.length;
            const scopeSnapshot = {
                brushed: [],
                memorized: [],
                mastered: [],
                wrong: [],
                favorite: [],
                history: []
            };
            chosenSubjects.forEach(subId => {
                const one = getProgressSnapshot(subId);
                scopeSnapshot.brushed.push(...one.brushed);
                scopeSnapshot.memorized.push(...one.memorized);
                scopeSnapshot.mastered.push(...one.mastered);
                scopeSnapshot.wrong.push(...one.wrong);
                scopeSnapshot.favorite.push(...one.favorite);
                scopeSnapshot.history.push(...one.history);
            });
            if (exportType === 'progress') {
                const data = {
                    header: {
                        appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                        version: CURRENT_APP_VERSION,
                        exportDate: new Date().toISOString(),
                        userId: currentUser?.id || 'guest',
                        exportType: 'progress',
                        scopeSubjectIds: chosenSubjects,
                        scopeMode: isAll ? 'all' : 'partial'
                    },
                    payload: {
                        brushedIds: Array.from(new Set(scopeSnapshot.brushed)),
                        memorizedIds: Array.from(new Set(scopeSnapshot.memorized)),
                        masteredIds: Array.from(new Set(scopeSnapshot.mastered)),
                        wrongIds: Array.from(new Set(scopeSnapshot.wrong)),
                        favoriteIds: Array.from(new Set(scopeSnapshot.favorite)),
                        history: dedupeAndSortHistory(scopeSnapshot.history.map(sanitizePrivateHistoryEntry))
                    }
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `HFUT_Quiz_CF_Progress_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setSyncStatus('success');
                setSyncMsg("导出成功");
                return;
            }
            const banks = {};
            for (const sub of subjectList) {
                const key = getBankCacheKey(sub.id);
                const cached = await safeGet(key, null);
                if (cached && Object.keys(cached).length > 0) {
                    banks[sub.id] = cached;
                } else if (sub.id === selectedSubject && allQuestionBank && Object.keys(allQuestionBank).length > 0) {
                    banks[sub.id] = allQuestionBank;
                }
            }
            if (!Object.keys(banks).length) {
                throw new Error(excludedPrivateBankCount?'私有题库由服务器加密管理，不包含在通用题库导出中；请先选择公开或自定义题库。':'未找到可导出的题库缓存，请先进入对应题库页面完成加载。');
            }
            if (exportType === 'bundle') {
                const bundleData = {
                    header: {
                        appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                        version: CURRENT_APP_VERSION,
                        exportDate: new Date().toISOString(),
                        userId: currentUser?.id || 'guest',
                        exportType: 'bundle',
                        scopeSubjectIds: subjectList.map(s=>s.id),
                        excludedPrivateBankCount,
                        scopeMode: isAll && excludedPrivateBankCount===0 ? 'all' : 'partial'
                    },
                    subjects: subjectList.map(s => ({
                        id: s.id,
                        name: s.name,
                        isCustom: !!s.isCustom,
                        shortName: s.shortName || '',
                        icon: s.icon || '',
                        lectures: s.lectures || []
                    })),
                    banks,
                    payload: {
                        brushedIds: Array.from(new Set(scopeSnapshot.brushed)),
                        memorizedIds: Array.from(new Set(scopeSnapshot.memorized)),
                        masteredIds: Array.from(new Set(scopeSnapshot.mastered)),
                        wrongIds: Array.from(new Set(scopeSnapshot.wrong)),
                        favoriteIds: Array.from(new Set(scopeSnapshot.favorite)),
                        history: dedupeAndSortHistory(scopeSnapshot.history)
                    }
                };
                const blob = new Blob([JSON.stringify(bundleData, null, 2)], {type: 'application/json'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `HFUT_Quiz_CF_Bundle_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setSyncStatus('success');
                setSyncMsg("导出成功");
                return;
            }
            const rawData = {
                header: {
                    appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                    version: CURRENT_APP_VERSION,
                    exportDate: new Date().toISOString(),
                    userId: currentUser?.id || 'guest',
                    exportType: 'raw_bank',
                    scopeSubjectIds: chosenSubjects,
                    scopeMode: isAll ? 'all' : 'partial'
                },
                subjects: subjectList.map(s => ({
                    id: s.id,
                    name: s.name,
                    isCustom: !!s.isCustom,
                    shortName: s.shortName || '',
                    icon: s.icon || ''
                })),
                banks
            };
            const blob = new Blob([JSON.stringify(rawData, null, 2)], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `HFUT_Quiz_CF_RawBank_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setSyncStatus('success');
            setSyncMsg("导出成功");

        } catch (err) {
            console.error('Export failed', err);
            setSyncStatus('error');
            setSyncMsg("导出失败");
        }
    };
    /**
     * 【新增】从 JSON 文件恢复本地刷题记录
     */
    const handleImportProgress = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                const exportType = data?.header?.exportType || (data?.banks ? 'raw_bank' : 'progress');
                const fileScopeIds = Array.isArray(data?.header?.scopeSubjectIds)
                    ? data.header.scopeSubjectIds
                    : (data?.header?.scopeSubjectId ? [data.header.scopeSubjectId] : []);
                const subjectMetaMap = new Map();
                (Array.isArray(data?.subjects) ? data.subjects : []).forEach(s => {
                    if (s && s.id) subjectMetaMap.set(s.id, s);
                });
                const idsFromBanks = data?.banks && typeof data.banks === 'object' ? Object.keys(data.banks) : [];
                const idsFromPayload = (() => {
                    const p = data?.payload || data?.progress || {};
                    const allIds = [
                        ...(Array.isArray(p.brushedIds) ? p.brushedIds : []),
                        ...(Array.isArray(p.memorizedIds) ? p.memorizedIds : []),
                        ...(Array.isArray(p.masteredIds) ? p.masteredIds : []),
                        ...(Array.isArray(p.wrongIds) ? p.wrongIds : []),
                        ...(Array.isArray(p.favoriteIds) ? p.favoriteIds : []),
                        ...((Array.isArray(p.history) ? p.history : []).map(h => h?.questionId).filter(Boolean))
                    ];
                    return Array.from(new Set(allIds.map(id => getQuestionSubjectId(id)).filter(Boolean)));
                })();
                const importScopeIds = Array.from(new Set([
                    ...fileScopeIds,
                    ...idsFromBanks,
                    ...idsFromPayload
                ]));
                const importScopeOptions = importScopeIds.map(id => {
                    const meta = subjectMetaMap.get(id);
                    const local = allSubjects.find(s => s.id === id);
                    return {
                        value: id,
                        label: meta?.name || local?.name || id
                    };
                });
                if (!importScopeOptions.length) {
                    throw new Error("导入文件中未解析到题库范围信息。");
                }
                const chosenSubjects = await openSubjectSelectorModal({
                    title: '导入目标题库',
                    description: '支持单选/多选，只导入到你选中的题库范围',
                    allowMulti: true,
                    options: importScopeOptions,
                    defaultValues: importScopeIds
                });
                if (!chosenSubjects || !chosenSubjects.length) {
                    event.target.value = '';
                    return;
                }
                const importBanks = exportType === 'raw_bank' || exportType === 'bundle' || !!data?.banks;
                if (importBanks && data?.banks && typeof data.banks === 'object') {
                    const importedSubjects = Array.isArray(data.subjects) ? data.subjects : [];
                    const importedCustomSubs = importedSubjects
                        .filter(s => s && s.isCustom && chosenSubjects.includes(s.id))
                        .map(s => {
                            const lectures = Array.isArray(s.lectures) && s.lectures.length
                                ? s.lectures
                                : (data?.banks?.[s.id] ? Object.keys(data.banks[s.id]).map((k, i) => ({ id: Number(k) || (i + 1), name: `章节${k}` })) : []);
                            return toStorableCustomSubject({
                                id: s.id,
                                name: s.name,
                                shortName: s.shortName || s.name,
                                icon: s.icon || '📚',
                                isCustom: true,
                                lectures
                            });
                        });
                    const missingCustomFromBanks = chosenSubjects
                        .filter(id => String(id).startsWith('custom_'))
                        .filter(id => !importedCustomSubs.find(s => s.id === id))
                        .map(id => {
                            const bank = data?.banks?.[id] || {};
                            const lectures = Object.keys(bank).map((k, i) => ({ id: Number(k) || (i + 1), name: `章节${k}` }));
                            return toStorableCustomSubject({
                                id,
                                name: subjectMetaMap.get(id)?.name || id,
                                shortName: subjectMetaMap.get(id)?.shortName || subjectMetaMap.get(id)?.name || id,
                                icon: subjectMetaMap.get(id)?.icon || '📚',
                                isCustom: true,
                                lectures
                            });
                        });
                    const nextImportedCustoms = [...importedCustomSubs, ...missingCustomFromBanks];
                    if (nextImportedCustoms.length) {
                        const mergedCustom = [...customSubjects];
                        nextImportedCustoms.forEach(sub => {
                            const idx = mergedCustom.findIndex(x => x.id === sub.id);
                            if (idx >= 0) mergedCustom[idx] = sub;
                            else mergedCustom.push(sub);
                        });
                        const normalizedMergedCustom = normalizeCustomSubjects(mergedCustom);
                        setCustomSubjects(normalizedMergedCustom);
                        await safeSet('custom_subjects_list', normalizedMergedCustom);
                    }
                    for (const subId of chosenSubjects) {
                        if(String(subId).startsWith('private-'))continue;
                        if (data.banks[subId]) {
                            const restoredBank=String(subId).startsWith('custom_')?enrichCustomBank(data.banks[subId]):data.banks[subId];
                            await safeSet(getBankCacheKey(subId), restoredBank);
                            if (subId === selectedSubject) {
                                setAllQuestionBank(restoredBank);
                                setBankStatus('ready');
                            }
                        }
                    }
                }
                const hasProgress = exportType === 'progress' || exportType === 'bundle' || !!data?.payload || !!data?.progress;
                if (!hasProgress) {
                    setSyncStatus('success');
                    setSyncMsg("题库导入完成");
                    alert("题库导入完成，可直接开始刷题。");
                    event.target.value = '';
                    return;
                }
                // 允许一些宽松的格式检查
                const p = data.payload || data.progress || data;
                if (!p.brushedIds && !p.history) {
                    setSyncStatus('success');
                    setSyncMsg("题库导入完成");
                    alert("题库导入完成（该文件不包含答题状态）。");
                    event.target.value = '';
                    return;
                }
                const importedBrushed = filterProgressBySubject(Array.from(normalizeSet(p.brushedIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedMemorized = filterProgressBySubject(Array.from(normalizeSet(p.memorizedIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedMastered = filterProgressBySubject(Array.from(normalizeSet(p.masteredIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedWrong = filterProgressBySubject(Array.from(normalizeSet(p.wrongIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedFavorite = filterProgressBySubject(Array.from(normalizeSet(p.favoriteIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedHistory = dedupeAndSortHistory(filterHistoryBySubject(p.history || [], 'all')
                    .filter(h => chosenSubjects.includes(getQuestionSubjectId(h.questionId))));
                const confirmMerge = window.confirm("发现有效数据。点击'确定'将新数据与当前进度【合并】，点击'取消'则【覆盖】当前进度。");
                if (confirmMerge) {
                    setBrushedIds(prev => new Set([...prev, ...importedBrushed]));
                    setMemorizedIds(prev => new Set([...prev, ...importedMemorized]));
                    setMasteredIds(prev => new Set([...prev, ...importedMastered]));
                    setWrongIds(prev => new Set([...prev, ...importedWrong]));
                    setFavoriteIds(prev => new Set([...prev, ...importedFavorite]));
                    setHistory(prev => {
                        const combined = [...importedHistory, ...prev];
                        return dedupeAndSortHistory(combined);
                    });
                } else {
                    if (window.confirm("❗ 警告：完全覆盖将清空当前所有本地进度及历史，确定继续吗？")) {
                        if (chosenSubjects.length === allSubjects.length) {
                            setBrushedIds(new Set(importedBrushed));
                            setMemorizedIds(new Set(importedMemorized));
                            setMasteredIds(new Set(importedMastered));
                            setWrongIds(new Set(importedWrong));
                            setFavoriteIds(new Set(importedFavorite));
                            setHistory(dedupeAndSortHistory(importedHistory));
                        } else {
                            setBrushedIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedBrushed
                            ]));
                            setMemorizedIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedMemorized
                            ]));
                            setMasteredIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedMastered
                            ]));
                            setWrongIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedWrong
                            ]));
                            setFavoriteIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedFavorite
                            ]));
                            setHistory(prev => {
                                const remained = prev.filter(h => !h?.questionId || !chosenSubjects.includes(getQuestionSubjectId(h.questionId)));
                                return dedupeAndSortHistory([...remained, ...importedHistory]);
                            });
                        }
                    } else {
                        event.target.value = '';
                        return;
                    }
                }
                setSyncStatus('success');
                setSyncMsg("导入完成");
                if (importBanks) {
                    alert("导入完成：题库与答题状态均已处理，可直接使用。");
                }
            } catch (err) {
                console.error('Import failed', err);
                alert("导入失败: " + err.message);
                setSyncStatus('error');
                setSyncMsg("导入出错");
            }
        };
        reader.readAsText(file);
        // 清空 input 确保同一个文件能多次触发
        event.target.value = '';
    };
    const performReset = async () => {
        cancelSessionSaveRef.current?.();
        if(activeTrialSubject){
            try{
                const subject=activeTrialSubject.learningSubject;
                await updateLearning(trialUser,subject,()=>({events:[],cursor:0}));
                writeDraft(trialUser,subject,null);writeExclusions(trialUser,subject,null);
            }catch(error){setSyncMsg('试用学习进度重置失败，请重试');setSyncStatus('error');return;}
            const empty=writePrivateBankTrialProgress(activeTrialSubject.bankId,currentUser?.id,{...emptyPrivateBankTrialProgress(),fingerprints:trialProgress?.fingerprints||{}});
            setTrialProgress(empty);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});
            setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setCurrentIndex(0);
            setSubjectLastSession(selectedSubject,null);setShowResetModal(false);setSyncMsg('试用进度已重置');setSyncStatus('success');
            return;
        }
        setBrushedIds(new Set());
        setMemorizedIds(new Set());
        setMasteredIds(new Set());
        setCorrectStreaks({});
        setWrongIds(new Set());
        setFavoriteIds(new Set());
        setHistory([]);
        setLastSessions({});
        clearPrivatePractice(currentUser?.id);setPrivatePracticeRevision(v=>v+1);
        loadedSessionSubjectsRef.current.clear();
        mutatedSessionSubjectsRef.current.clear();
        
        // 同时物理清理 IndexedDB (localforage) 与 localStorage 的进度缓存，确保重置彻底干净
        localforage.removeItem('app_brushedIds').catch(console.warn);
        localforage.removeItem('app_memorizedIds').catch(console.warn);
        localforage.removeItem('app_masteredIds').catch(console.warn);
        localforage.removeItem('app_correctStreaks').catch(console.warn);
        localforage.removeItem('app_wrongIds').catch(console.warn);
        localforage.removeItem('app_favoriteIds').catch(console.warn);
        localforage.removeItem('app_history').catch(console.warn);
        clearAllLastSessions(allSubjects.map(s => s.id)).catch(console.error);

        localStorage.removeItem('app_brushedIds');
        localStorage.removeItem('app_memorizedIds');
        localStorage.removeItem('app_masteredIds');
        localStorage.removeItem('app_correctStreaks');
        localStorage.removeItem('app_wrongIds');
        localStorage.removeItem('app_favoriteIds');
        localStorage.removeItem('app_history');
        clearAutoMasterNoticeSeen();
        clearAutoUnmasterNoticeSeen();
        setAutoMasterNotice(null);
        
        setShowResetModal(false);
        setSyncMsg("进度已重置");
        setSyncStatus("success");
    };
    const generateAndStartQuiz = async (mode = 'quiz') => {
        if(bankStatus!=='ready')return;
        const selectedTypes=normalizeQuizQuestionTypes(quizConfig.type);
        if(!selectedTypes.length){
            alert('请至少选择一种题型');
            return;
        }
        const requestedCount=quizConfig.count==='all'
            ? Infinity
            : quizConfig.count==='custom'
                ? Number(quizConfig.customCount)
                : Number(quizConfig.count);
        if(quizConfig.count==='custom'&&(!Number.isSafeInteger(requestedCount)||requestedCount<1)){
            alert('请输入大于 0 的整数题量');
            return;
        }
        if(activePrivateBankProvider){
            try{
                const selected=await activePrivateBankProvider.selectQuiz({config:{...quizConfig,type:selectedTypes,mode},brushedIds:[...effectiveBrushedIds],memorizedIds:[...effectiveMemorizedIds],wrongIds:[...effectiveWrongIds],favoriteIds:[...effectiveFavoriteIds],masteredIds:[...effectiveMasteredIds]});
                if(!selected.length){alert('该条件下没有可用题目');return;}
                setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(selected);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode(mode);
            }catch(error){alert('私有题库生成练习失败：'+error.message);}
            return;
        }
        let sourcePool=quizConfig.lectureId===0?Object.values(allQuestionBank).flat():(allQuestionBank[quizConfig.lectureId]||[]);
        sourcePool=sourcePool.filter(q=>selectedTypes.includes(q.type));
        if(quizConfig.filter==='new'){const doneIds=mode==='memorize'?effectiveMemorizedIds:effectiveBrushedIds;sourcePool=sourcePool.filter(q=>!doneIds.has(q.id));}
        else if(quizConfig.filter==='wrong')sourcePool=sourcePool.filter(q=>effectiveWrongIds.has(q.id));
        else if(quizConfig.filter==='favorite')sourcePool=sourcePool.filter(q=>effectiveFavoriteIds.has(q.id));
        else if(quizConfig.filter==='unmastered')sourcePool=sourcePool.filter(q=>q.masteryEligible!==false&&!effectiveMasteredIds.has(q.id));
        else if(quizConfig.filter==='mastered')sourcePool=sourcePool.filter(q=>q.masteryEligible!==false&&effectiveMasteredIds.has(q.id));
        if(!sourcePool.length){alert('该条件下没有可用题目');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);const shuffled=[...sourcePool].sort(()=>0.5-Math.random());
        const limit=quizConfig.count==='all'?shuffled.length:Math.min(shuffled.length,Math.max(1,Math.floor(requestedCount)));
        const selected=shuffled.slice(0,limit);
        // 普通刷题与背题统一在抽样后聚合相似题，保持题目集合和独立作答记录不变。
        setQuestions(orderQuestionsBySimilarity(selected));setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode(mode);
    };
    const resumeLastSession = () => {
        const session = lastSession;
        if (!session) return;
        if((activeTrialSubject||session.subjectId==='cql-hanzi'||session.subjectId.startsWith('private-'))&&bankStatus!=='ready')return;
        const live=new Map(Object.values(allQuestionBank||{}).flat().map(q=>[q.id,q]));
        const resumed=session.subjectId==='cql-hanzi'?session.questions.map(q=>live.get(canonicalHanziId(q.id))||q):session.questions;
        const restoredAnswers = {...session.answerResults};
        const restoredSelections = {...session.selectedByQuestion};
        const restoredFillInputs = {...session.fillInputsByQuestion};
        // Cached answer feedback refers to old option indices. Keep global progress, but
        // never attach old correctness / selected indices to a changed question.
        if(session.subjectId==='cql-hanzi')session.questions.forEach((old,index)=>{
            const current=resumed[index];
            if(current!==old&&(JSON.stringify(current.options)!==JSON.stringify(old.options)||JSON.stringify(current.rawAnswer)!==JSON.stringify(old.rawAnswer))){
                delete restoredAnswers[current.id];delete restoredSelections[current.id];delete restoredFillInputs[current.id];
            }
        });
        const currentQ = resumed?.[session.currentIndex];
        const currentQid = currentQ?.id;
        const currentSelection = currentQid ? (restoredSelections[currentQid] || []) : [];
        const currentFillInput = currentQid ? (restoredFillInputs[currentQid] || []) : [];
        const answered = currentQid ? Object.prototype.hasOwnProperty.call(restoredAnswers, currentQid) : false;

        runTransition(() => {
            setQuestions(String(selectedSubject||session.subjectId||'').startsWith('custom_')?resumed.map(enrichCustomQuestion):resumed);
            setCurrentIndex(session.currentIndex);
            if (session.quizConfig) setQuizConfig(session.quizConfig);
            setAnswerResults(restoredAnswers);
            setSelectedByQuestion(restoredSelections);
            setFillInputsByQuestion(restoredFillInputs);
            setSelectedIndices(currentSelection);
            setFillInputs(currentFillInput);
            setIsAnswered(answered);
            setShowExplanation(answered);
            setCurrentMode(session.mode);
        });
    };
    const startMistakeNotebook = async () => {
        if(bankStatus!=='ready')return;
        if(activePrivateBankProvider){try{const rows=await activePrivateBankProvider.selectByIds([...effectiveWrongIds]);if(!rows.length){alert('暂无错题记录，继续保持！');return;}setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(rows);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('mistakes');}catch(error){alert('读取私有错题失败：'+error.message);}return;}
        const wrongQs=Object.values(allQuestionBank).flat().filter(q=>effectiveWrongIds.has(q.id));
        if(!wrongQs.length){alert('暂无错题记录，继续保持！');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);wrongQs.sort(()=>0.5-Math.random());setQuestions(wrongQs);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('mistakes');
    };
    const startFavoriteNotebook = async () => {
        if(bankStatus!=='ready')return;
        if(activePrivateBankProvider){try{const rows=await activePrivateBankProvider.selectByIds([...effectiveFavoriteIds]);if(!rows.length){alert('暂无收藏题目，做题时点击星标即可收藏！');return;}setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(rows);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('favorites');}catch(error){alert('读取私有收藏失败：'+error.message);}return;}
        const favQs=Object.values(allQuestionBank).flat().filter(q=>effectiveFavoriteIds.has(q.id));
        if(!favQs.length){alert('暂无收藏题目，做题时点击星标即可收藏！');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);favQs.sort(()=>0.5-Math.random());setQuestions(favQs);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('favorites');
    };
    const performSearch = async (keyword = searchKeyword) => {
        if(bankStatus!=='ready')return;
        if(!keyword.trim()&&!searchFilters.onlyFavorites){setSearchResults([]);setShowSearchResults(false);return;}
        try{
            const results=activePrivateBankProvider?await activePrivateBankProvider.search({keyword,filters:searchFilters,brushedIds:[...effectiveBrushedIds],favoriteIds:[...effectiveFavoriteIds]}):searchQuestionBank(Object.values(allQuestionBank).flat(),keyword,searchFilters,effectiveBrushedIds,effectiveFavoriteIds);
            setSearchResults(results);setShowSearchResults(true);
        }catch(error){setSearchResults([]);setShowSearchResults(true);console.warn('题库搜索失败',error);}
    };
    // Resume only after the authorized Worker has verified the full payload.
    useEffect(()=>{
        const pending=pendingTrialResumeRef.current,provider=activePrivateBankProvider;
        if(!pending||pending.subjectId!==selectedSubject||pending.uid!==String(currentUser?.id)||bankStatus!=='ready'||!provider||!activePrivateBankSummary)return;
        let cancelled=false;
        (async()=>{
            const matched=await provider.matchTrialFingerprints(pending.fingerprints||{});
            if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
            const progress=filterTrialProgress(pending.progress,matched);
            const matchedSet=new Set(matched);
            if(matched.length){
                const trialSubject=pending.learningSubject;
                // Only load events belonging to the original verified snapshot.
                const [guest,own]=trialSubject?.startsWith('custom_trial_'+provider.bankId+'_')?await Promise.all([loadLearning(null,trialSubject),loadLearning(currentUser,trialSubject)]):[{events:[]},{events:[]}];
                const trialEvents=unionEvents(guest.events,own.events).filter(e=>e.kind==='plan'||matchedSet.has(e.questionId));
                const validated=parseBackup(JSON.stringify(makeBackup(pending.subjectId,trialEvents)),pending.subjectId,matched);
                if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
                await updateLearning(currentUser,pending.subjectId,old=>{
                    const hasPlan=old.events.some(e=>e.kind==='plan');
                    const events=validated.filter(e=>e.kind!=='plan'||!hasPlan);
                    return {...old,events:unionEvents(events,old.events)};
                });
                scheduleLearningSync(currentUser,pending.subjectId).catch(()=>{});
                if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
                setBrushedIds(prev=>new Set([...prev,...progress.brushed]));
                setWrongIds(prev=>new Set([...prev,...progress.wrong.filter(id=>!progress.mastered.includes(id))]));
                setFavoriteIds(prev=>new Set([...prev,...progress.favorites]));
                setMasteredIds(prev=>new Set([...prev,...progress.mastered.filter(id=>!nonMasteryQuestionIds.has(id))]));
                setMemorizedIds(prev=>new Set([...prev,...progress.memorized]));
                setCorrectStreaks(prev=>({...prev,...Object.fromEntries(Object.entries(progress.correctStreaks).filter(([id])=>!nonMasteryQuestionIds.has(id)))}));
                if(progress.history.length)setHistory(prev=>dedupeAndSortHistory([...progress.history,...prev]));
            }
            if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
            if(pending.mode==='search'){
                const filters=pending.filters||{lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false};
                const results=await provider.search({keyword:pending.keyword||'',filters,brushedIds:[...new Set([...brushedIds,...progress.brushed])],favoriteIds:[...new Set([...favoriteIds,...progress.favorites])]});
                if(cancelled)return;
                setSearchKeyword(pending.keyword||'');setSearchFilters(filters);setIsSearchOpen(true);setSearchResults(results);setShowSearchResults(true);
            }else if(pending.mode==='smart-learning'){
                runTransition(()=>{
                    setTrialLearningResume({subjectId:pending.subjectId,questionId:matchedSet.has(pending.questionId)?pending.questionId:null});
                    setCurrentMode('smart-learning');
                },{animateNavCenter:true});
            }else if(pending.mode==='browse'){
                runTransition(()=>setCurrentMode('browse'));
            }else if(matchedSet.has(pending.questionId)){
                const refs=activePrivateBankSummary.questions;
                const position=refs.findIndex(q=>q.id===pending.questionId);
                if(position>=0){
                    runTransition(()=>{
                        setQuestions([...refs.slice(position),...refs.slice(0,position)]);setCurrentIndex(0);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setSubjectLastSession(selectedSubject,null);setCurrentMode('quiz');
                    });
                }
            }
            pendingTrialResumeRef.current=null;
        })().catch(error=>{
            if(!cancelled){pendingTrialResumeRef.current=null;setSyncMsg('已解锁；试用记录暂未迁移，原本地记录仍保留。');console.warn('试用衔接失败',error.message);}
        });
        return()=>{cancelled=true;};
    },[selectedSubject,bankStatus,activePrivateBankProvider,currentUser?.id,activePrivateBankSummary]);
    // ✅ 提交问题结果 (推入缓冲池，攒够 40 题随 sync-all 合并上报)
    const submitQuestionResult = async (questionId,isCorrect,questionTitle,category,userAnswer='',attemptId=crypto.randomUUID())=>{
        if(!questionId||questionId.startsWith('custom_')||!api.getCurrentUser()?.privacy?.shareStats||!currentUser)return;
        const uid=currentUser.id;
        if(String(api.getCurrentUser()?.id)!==String(uid))return;
        if(isPrivateQuestionId(questionId)){
            const bankId=selectedSubject?.startsWith('private-')?selectedSubject.slice(8):null;
            const questionPrefix=bankId?'PRV-'+bankId+'-Q':'';
            if(activeTrialSubject||!bankId||!questionId.startsWith(questionPrefix)||!/^[1-9][0-9]*$/.test(questionId.slice(questionPrefix.length)))return;
            if(privateStatsBuffer.current.some(item=>item.attemptId===attemptId))return;
            const bankVersion=Number(activePrivateBankSummary?.version);
            if(!Number.isSafeInteger(bankVersion)||bankVersion<1)return;
            const attempt={bankId,version:bankVersion,attemptId,questionId,isCorrect:!!isCorrect,statsEpoch:api.getCurrentUser()?.privacy?.statsEpoch};
            privateStatsBuffer.current.push(attempt);
            try{
                const saved=await writePrivateStats(uid,[attempt]);
                if(String(api.getCurrentUser()?.id)!==String(uid))return;
                privateStatsBuffer.current=[...new Map([...saved,...privateStatsBuffer.current].map(item=>[item.attemptId,item])).values()];
            }catch(err){console.error('私有题库统计本地保存失败',err);setSyncMsg('私有题库统计待保存');}
            scheduleProgressSync();
            if(privateStatsBuffer.current.length>=BATCH_THRESHOLD)setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),0);
            return;
        }
        if(statsOwnerRef.current!==String(uid)){statsOwnerRef.current=String(uid);statsBuffer.current=[];}
        if(statsBuffer.current.some(s=>s.attemptId===attemptId))return;
        const attempt={attemptId,questionId,isCorrect:!!isCorrect,questionTitle,category,userAnswer:userAnswer==='忘记了'||/^[A-Z]{1,26}$/.test(userAnswer)?userAnswer:'Unknown',statsEpoch:api.getCurrentUser()?.privacy?.statsEpoch};
        statsBuffer.current.push(attempt);
        try{await writeStats(uid,[attempt]);}catch(err){console.error('答题统计本地保存失败',err);setSyncMsg('答题统计待保存');}
        scheduleProgressSync();
        if(statsBuffer.current.length>=BATCH_THRESHOLD)setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),0);
    };
    const handleLearningAttempt=async attempt=>{
        if(!attempt||selectedSubjectRef.current!==selectedSubject)return;
        const source=attempt.source==='exam-cram'?'exam-cram':'smart-learning';
        applyResultStats(attempt.questionId,attempt.personalCorrect,{countMastered:attempt.countMastered,source});
        appendHistoryEntry({
            id:attempt.attemptId,questionId:attempt.questionId,
            ...(!isPrivateQuestionId(attempt.questionId)?{questionTitle:attempt.questionTitle}:{}),
            ...hanziHistoryRevision(attempt.questionId),
            action:'answer',source,isCorrect:attempt.personalCorrect,countMastered:attempt.countMastered!==false,
            ...((activeTrialSubject||!isPrivateQuestionId(attempt.questionId))&&source==='exam-cram'?{exam:attempt.exam}:{}),
            objectiveCorrect:attempt.objective?attempt.isCorrect:undefined,
            ...(!isPrivateQuestionId(attempt.questionId)?{userAnswer:attempt.userAnswer}:{}),
            timestamp:attempt.timestamp,
            ...(!isPrivateQuestionId(attempt.questionId)&&Array.isArray(attempt.wrongOptionTexts)?{wrongOptionTexts:attempt.wrongOptionTexts}:{})
        });
        if(attempt.objective)await submitQuestionResult(attempt.questionId,attempt.isCorrect,attempt.questionTitle,attempt.category,attempt.questionType==='fill'?'Unknown':attempt.userAnswer,attempt.attemptId);
    };
    const getQuestionDetails = (questionId) => {
        for (const lectureId in allQuestionBank) {
            const questions = allQuestionBank[lectureId];
            const question = questions.find(q => q.id === questionId);
            if (question) return question;
        }
        return null;
    };
    // ✅ 改动：加载排行榜 (仅官方题库可用，带 30 分钟本地持久化缓存)
    const rankingCacheRef = useRef({});
    const RANKING_CACHE_TTL = 30 * 60 * 1000;
    const loadWrongQuestionRanking = async (subjectId = selectedSubject, force = false) => {
        if (!subjectId || subjectId.startsWith('custom_')) {
            setWrongQuestionRanking([]);
            setRankingLoading(false);
            setRankingError('');
            return;
        }
        if(subjectId.startsWith('private-')){
            const bankId=subjectId.slice(8);
            const provider=activePrivateBankProvider?.bankId===bankId?activePrivateBankProvider:null;
            const isSharedXigaiBank=bankId===SHARED_XIGAI_PRIVATE_BANK_ID;
            if(activeTrialSubject||!provider){
                setWrongQuestionRanking([]);
                setRankingError('请先完整解锁并加载该私有题库，再查看易错榜');
                setRankingLoading(false);
                return;
            }
            setRankingLoading(true);
            setRankingError('');
            setWrongQuestionRanking([]);
            try{
                const result=await api.getPrivateBankRanking(bankId,LEADERBOARD_LIMIT);
                const rows=Array.isArray(result?.ranking)?result.ranking:[];
                const knownQuestions=activePrivateBankSummary?.bankId===bankId?activePrivateBankSummary.questions:null;
                const questionReferences=new Map((Array.isArray(knownQuestions)?knownQuestions:[]).map(question=>[question.id,question]));
                let parsed=rows
                    .filter(item=>!Array.isArray(knownQuestions)||questionReferences.has(item.questionId))
                    .map(item=>{
                        const question=questionReferences.get(item.questionId);
                        return {...item,category:question?.category||currentSubject?.name||'私有题库'};
                    });

                // 习概付费题库直接合并智慧马院免费版的同题统计，不另设第二个榜单。
                // 题目映射在私有 Worker 内完成；只有无歧义匹配成功的题目才会合并。
                if(isSharedXigaiBank&&Array.isArray(knownQuestions)){
                    try{
                        const [sharedResult,sourceQuestions]=await Promise.all([
                            api.getWrongQuestionRanking(SHARED_XIGAI_SOURCE_LIMIT,SHARED_XIGAI_SOURCE_SUBJECT_ID,force),
                            loadSharedXigaiRankingQuestions()
                        ]);
                        if(selectedSubjectRef.current!==subjectId)return;
                        const sharedRows=Array.isArray(sharedResult?.ranking)?sharedResult.ranking:[];
                        if(sharedRows.length){
                            const matchKey=bankId+':'+(Number(activePrivateBankSummary?.version)||0)+':'+BANK_CACHE_VERSION;
                            let matches=sharedRankingMatchesRef.current[matchKey];
                            if(!Array.isArray(matches)||matches.length!==sourceQuestions.length){
                                matches=await provider.matchQuestions(sourceQuestions);
                                if(selectedSubjectRef.current!==subjectId)return;
                                sharedRankingMatchesRef.current[matchKey]=matches;
                            }
                            parsed=mergePrivateAndSharedRanking({
                                privateRows:parsed,
                                sharedRows,
                                sourceQuestions,
                                matches,
                                questionReferences,
                                limit:LEADERBOARD_LIMIT
                            });
                        }
                    }catch(sharedError){
                        // 免费版共享统计暂时不可用时，仍正常展示付费题库自己的统计。
                        console.warn('智慧马院习概共享易错数据合并失败，暂时保留本题库统计:',sharedError);
                    }
                }
                if(selectedSubjectRef.current===subjectId)setWrongQuestionRanking(parsed);
            }catch(error){
                console.error('加载私有题库易错榜失败:',error);
                if(selectedSubjectRef.current===subjectId)setRankingError(error.message||'私有题库易错榜暂不可用');
            }finally{
                if(selectedSubjectRef.current===subjectId)setRankingLoading(false);
            }
            return;
        }
        if (!force) {
            const memCached = rankingCacheRef.current[subjectId];
            if (memCached && Date.now() - memCached.ts < RANKING_CACHE_TTL) {
                setWrongQuestionRanking(memCached.data);
                setRankingLoading(false);
                setRankingError('');
                return;
            }
            try {
                const raw = localStorage.getItem(`app_ranking_cache_${subjectId}`);
                if (raw) {
                    const diskCached = JSON.parse(raw);
                    if (diskCached && Date.now() - diskCached.ts < RANKING_CACHE_TTL && Array.isArray(diskCached.data)) {
                        rankingCacheRef.current[subjectId] = diskCached;
                        setWrongQuestionRanking(diskCached.data);
                        setRankingLoading(false);
                        setRankingError('');
                        return;
                    }
                }
            } catch {
                // 忽略本地排行榜缓存解析异常
            }
        }
        setWrongQuestionRanking([]);
        setRankingLoading(true);
        setRankingError('');
        try {
            const result = await api.getWrongQuestionRanking(LEADERBOARD_LIMIT, subjectId, force);
            if (result && Array.isArray(result.ranking)) {
                const parsedRanking = result.ranking
                    .filter(item => item && getQuestionSubjectId(item.questionId) === subjectId)
                    .map(item => ({
                        ...item,
                        questionId: item.questionId
                    }));
                const cacheEntry = { ts: Date.now(), data: parsedRanking };
                rankingCacheRef.current[subjectId] = cacheEntry;
                try {
                    localStorage.setItem(`app_ranking_cache_${subjectId}`, JSON.stringify(cacheEntry));
                } catch {
                    // 忽略 localStorage 异常
                }
                setWrongQuestionRanking(parsedRanking);
            }
        } catch (e) {
            console.error('加载错题排行榜失败:', e);
            setRankingError(e.message||'全站易错榜暂不可用');
        }finally{
            setRankingLoading(false);
        }
    };
    const openRankingQuestion = async (rankItem) => {
        if(selectedSubject?.startsWith('private-')){
            const provider=activePrivateBankProvider;
            if(!provider){alert('私有题库运行环境尚未就绪，请返回后重试');return;}
            try{
                const questionDetail=await provider.getQuestion(rankItem.questionId);
                if(questionDetail)setViewingRankQuestion({...questionDetail,rankInfo:rankItem});
                else alert('该题目已不在当前私有题库版本中');
            }catch(error){alert(error.message||'私有题目读取失败');}
            return;
        }
        const questionDetail = getQuestionDetails(rankItem.questionId);
        if (questionDetail) {
            setViewingRankQuestion({...questionDetail, rankInfo: rankItem});
            loadQuestionThread(questionDetail.id);
        } else {
            alert('题库中未找到该题');
        }
    };
    const openSearchQuestion = (param) => {
        let questionItem = null;
        if (typeof param === 'number') {
            if (typeof searchResults !== 'undefined' && searchResults[param]) {
                questionItem = searchResults[param];
            }
        } else {
            questionItem = param;
        }
        if (!questionItem || !questionItem.id) {
            console.error("无法打开题目：题目数据不完整或 ID 缺失", param);
            return;
        }
        const existingRankData = (typeof wrongQuestionRanking !== 'undefined' && Array.isArray(wrongQuestionRanking))
            ? wrongQuestionRanking.find(r => r.questionId === questionItem.id)
            : null;
        const safeQuestion = {
            ...questionItem,
            options: Array.isArray(questionItem.options) ? questionItem.options : [],
            rawAnswer: Array.isArray(questionItem.rawAnswer) ? questionItem.rawAnswer : [],
            explanation: questionItem.explanation || "暂无解析",
            rankInfo: existingRankData ? {
                ...existingRankData,
                rank: `榜单 #${existingRankData.rank}`
            } : {
                rank: '搜索预览',
                errorCount: '-',
                totalAttempts: '-',
                errorRate: '-',
                optionStats: {}
            }
        };
        if (typeof setViewingRankQuestion === 'function') {
            setViewingRankQuestion(safeQuestion);
        }
        // 触发数据加载（使用聚合接口 /thread/:id）
        loadQuestionThread(questionItem.id);
    };
    // --- 交互逻辑重构 (本地乐观更新) ---
    // 提交评论
    const submitComment = async (questionId) => {
        if (!currentUser || !newComment.trim()) return;
        const validation = validateContent(newComment.trim());
        if (!validation.valid) {
            alert(validation.message);
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const tempId = 'temp_' + Date.now();
        const commentPayload = {
            id: tempId,
            questionId,
            content: newComment.trim(),
            author: currentUser.username || '我',
            authorId: currentUser.id,
            createdAt: new Date().toISOString(),
            likes: 0,
            liked: false,
            isTemp: true
        };
        // 乐观更新 UI
        setQuestionThread(prev => {
            const thread = prev[questionId] || {comments: [], explanations: []};
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: [commentPayload, ...thread.comments]
                }
            };
        });
        setNewComment('');
        try {
            // 发送请求，直接用返回值原地替换 tempId，0 二次 GET
            const res = await api.postComment(questionId, commentPayload.content);
            setSyncMsg('评论发布成功');
            setSyncStatus('success');
            if (res?.comment) {
                setQuestionThread(prev => {
                    const thread = prev[questionId] || { comments: [], explanations: [] };
                    const nextThread = {
                        ...thread,
                        comments: thread.comments.map(c => (c.id === tempId ? res.comment : c))
                    };
                    setCachedThread(questionId, nextThread);
                    return { ...prev, [questionId]: nextThread };
                });
                invalidateReportBundleCache();
            } else {
                await loadQuestionThread(questionId, true);
            }
        } catch (e) {
            console.error('发布评论失败:', e);
            setSyncMsg('评论发布失败');
            setSyncStatus('error');
            // 回滚
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        comments: thread.comments.filter(c => c.id !== tempId)
                    }
                };
            });
        }
    };
    // 点赞评论
    const handleLikeComment = async (questionId, comment) => {
        if (!currentUser || !comment?.id) return;
        if (comment.authorId && comment.authorId === currentUser.id) {
            alert("不能给自己点赞哦");
            return;
        }
        // 乐观更新
        const originalLiked = comment.liked;
        const originalLikes = comment.likes;
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            const newComments = thread.comments.map(c => {
                if (c.id === comment.id) {
                    return {
                        ...c,
                        liked: !originalLiked,
                        likes: originalLiked ? Math.max(0, originalLikes - 1) : originalLikes + 1
                    };
                }
                return c;
            });
            return {...prev, [questionId]: {...thread, comments: newComments}};
        });
        try {
            const result = await api.likeComment(comment.id);
            // 使用服务器返回的准确计数校准
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                const updatedThread = {
                    ...thread,
                    comments: thread.comments.map(c =>
                        c.id === comment.id
                            ? {
                                ...c,
                                likes: typeof result?.likes === 'number' ? result.likes : c.likes,
                                liked: typeof result?.liked === 'boolean' ? result.liked : c.liked
                            }
                            : c
                    )
                };
                setCachedThread(questionId, updatedThread);
                return {
                    ...prev,
                    [questionId]: updatedThread
                };
            });
        } catch (e) {
            console.error('点赞操作失败', e);
            // 回滚
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        comments: thread.comments.map(c =>
                            c.id === comment.id ? {...c, likes: originalLikes, liked: originalLiked} : c
                        )
                    }
                };
            });
        }
    };
    // 删除评论
    const handleDeleteComment = async (questionId, comment) => {
        if (!currentUser || !comment?.id || comment.authorId !== currentUser.id) return;
        if (!window.confirm('确定删除这条评论吗？')) return;
        const prevComments = questionThread[questionId]?.comments || [];
        // 乐观更新：直接移除
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: thread.comments.filter(c => c.id !== comment.id)
                }
            };
        });
        setEditingCommentId(null);
        setEditingCommentContent('');
        try {
            await api.request(`/comments/${comment.id}`, 'DELETE');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
        } catch (e) {
            console.error('删除评论失败', e);
            alert("删除失败，请重试");
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, comments: prevComments } };
            });
        }
    };
    const handleStartEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditingCommentContent(comment.content);
    };
    // 更新评论
    const handleUpdateComment = async (questionId) => {
        if (!editingCommentId) return;
        const content = editingCommentContent.trim();
        if (!content) return;
        const validation = validateContent(content);
        if (!validation.valid) {
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const prevComments = questionThread[questionId]?.comments || [];
        // 乐观更新
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: thread.comments.map(c =>
                        c.id === editingCommentId ? {...c, content: content} : c
                    )
                }
            };
        });
        const originalId = editingCommentId;
        setEditingCommentId(null);
        setEditingCommentContent('');
        try {
            await api.request(`/comments/${originalId}`, 'PUT', {content});
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
            setSyncStatus('success');
            setSyncMsg('评论已更新');
        } catch (e) {
            console.error('更新评论失败', e);
            setSyncStatus('error');
            setSyncMsg('更新失败');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, comments: prevComments } };
            });
        }
    };
    // 解析点赞
    const handleLikeExplanation = async (questionId, explanation) => {
        if (!currentUser || !explanation?.id) return;
        if (explanation.authorId && explanation.authorId === currentUser.id) return;
        const prevExplanations = questionThread[questionId]?.explanations || [];
        const originalVotes = explanation.votes || 0;
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            const newExps = thread.explanations.map(e => {
                if (e.id === explanation.id) {
                    const isLiked = !!e.liked;
                    return {
                        ...e,
                        liked: !isLiked,
                        votes: isLiked ? Math.max(0, originalVotes - 1) : originalVotes + 1
                    };
                }
                return e;
            });
            return {...prev, [questionId]: {...thread, explanations: newExps}};
        });
        try {
            const result = await api.voteExplanation(explanation.id);
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                const updatedThread = {
                    ...thread,
                    explanations: thread.explanations.map(e =>
                        e.id === explanation.id
                            ? {
                                ...e,
                                votes: typeof result?.votes === 'number' ? result.votes : e.votes,
                                liked: typeof result?.liked === 'boolean' ? result.liked : e.liked
                            }
                            : e
                    )
                };
                setCachedThread(questionId, updatedThread);
                return {
                    ...prev,
                    [questionId]: updatedThread
                };
            });
        } catch (e) {
            console.error('解析点赞失败', e);
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, explanations: prevExplanations } };
            });
        }
    };
    // 提交解析
    const submitUserExplanation = async (questionId) => {
        if (!currentUser || !newExplanation.trim()) return;
        const validation = validateContent(newExplanation.trim());
        if (!validation.valid) {
            alert(validation.message);
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const tempId = 'temp_exp_' + Date.now();
        const expPayload = {
            id: tempId,
            questionId,
            content: newExplanation.trim(),
            author: currentUser.username || '我',
            authorId: currentUser.id,
            createdAt: new Date().toISOString(),
            votes: 0,
            liked: false
        };
        setQuestionThread(prev => {
            const thread = prev[questionId] || {comments: [], explanations: []};
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    explanations: [expPayload, ...thread.explanations]
                }
            };
        });
        setNewExplanation('');
        setShowExplanationForm(false);
        try {
            const res = await api.postExplanation(questionId, expPayload.content);
            setSyncMsg('解析提交成功');
            setSyncStatus('success');
            if (res?.explanation) {
                setQuestionThread(prev => {
                    const thread = prev[questionId] || { comments: [], explanations: [] };
                    const nextThread = {
                        ...thread,
                        explanations: thread.explanations.map(e => (e.id === tempId ? res.explanation : e))
                    };
                    setCachedThread(questionId, nextThread);
                    return { ...prev, [questionId]: nextThread };
                });
                invalidateReportBundleCache();
            } else {
                await loadQuestionThread(questionId, true);
            }
        } catch (e) {
            console.error('提交解析失败:', e);
            alert("提交解析失败: " + (e.message || "未知错误"));
            setSyncMsg('解析提交失败');
            setSyncStatus('error');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        explanations: thread.explanations.filter(item => item.id !== tempId)
                    }
                };
            });
        }
    };
    const handleUpdateExplanation = async (questionId) => {
        if (!editingExplanationId) return;
        const content = editingExplanationContent.trim();
        if (!content) return;
        const validation = validateContent(content);
        if (!validation.valid) {
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const prevExplanations = questionThread[questionId]?.explanations || [];
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    explanations: thread.explanations.map(e =>
                        e.id === editingExplanationId ? {...e, content: content} : e
                    )
                }
            };
        });
        const originalId = editingExplanationId;
        setEditingExplanationId(null);
        setEditingExplanationContent('');
        try {
            await api.request(`/explanations/${originalId}`, 'PUT', {content});
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
            setSyncStatus('success');
            setSyncMsg('解析已更新');
        } catch (e) {
            console.error('更新解析失败:', e);
            setSyncStatus('error');
            setSyncMsg('更新解析失败');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, explanations: prevExplanations } };
            });
        }
    };
    const renderUserExplanations = (questionId) => {
        // 安全引用
        const list = questionThread[questionId]?.explanations;
        if (!list || list.length === 0) return null;
        return (
            <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <BookOpen size={14}/> 用户提供的解析
                </p>
                {list.map((exp) => {
                    const isOwner = exp.authorId === currentUser?.id;
                    const isEditing = editingExplanationId === exp.id;
                    return (
                        <div key={exp.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-2">
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between items-center">
                                <span>{exp.author} · {formatDate(exp.createdAt)}</span>
                                {isOwner && !isEditing && (
                                    <button onClick={() => {
                                        setEditingExplanationId(exp.id);
                                        setEditingExplanationContent(exp.content);
                                    }} className="text-blue-600 dark:text-blue-400 text-xs">编辑</button>
                                )}
                            </div>
                            {isEditing ? (
                                <div className="space-y-2">
                                <textarea
                                    value={editingExplanationContent}
                                    onChange={(e) => setEditingExplanationContent(e.target.value)}
                                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                                    rows={4}
                                />
                                    <div className="flex gap-2 justify-end text-xs">
                                        <button onClick={() => handleUpdateExplanation(questionId)}
                                                className="px-3 py-1 bg-blue-600 text-white rounded-lg">保存
                                        </button>
                                        <button onClick={() => {
                                            setEditingExplanationId(null);
                                            setEditingExplanationContent('');
                                        }} className="px-3 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg">取消
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <Markdown content={exp.content}/>
                                    <div className="flex items-center gap-3 text-xs">
                                        {isOwner ? (
                                            <div className="text-amber-600 flex items-center gap-1">
                                                <ThumbsUp size={12}/> {exp.votes || 0}
                                            </div>
                                        ) : (
                                            <button onClick={() => handleLikeExplanation(questionId, exp)}
                                                    className="flex items-center gap-1 text-amber-600 hover:text-amber-700">
                                                <ThumbsUp size={12}
                                                          fill={exp.liked ? "currentColor" : "none"}/> {exp.votes || 0}
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };
    const submitLocalNote = (questionId) => {
        const content = String(newComment || '').trim();
        if (!questionId || !content) return;
        const note = {
            id: Date.now(),
            content,
            createdAt: new Date().toISOString(),
            author: '本地备注'
        };
        setCustomNotes(prev => ({
            ...prev,
            [questionId]: [note, ...(Array.isArray(prev[questionId]) ? prev[questionId] : [])]
        }));
        setNewComment('');
        setSyncStatus('success');
        setSyncMsg('备注已保存（本地）');
    };
    const quizCommitRef=useRef(null);
    const completionPendingRef=useRef(false);
    const quizScrollRef=useQuestionScrollReset(questions[currentIndex]?currentMode+':'+currentIndex+':'+questions[currentIndex].id:null);
    const [quizMobileFooter,setQuizMobileFooter]=useState(null);
    const claimQuizAnswer=(q)=>{
        if(!q||isAnswered||completionPendingRef.current||quizCommitRef.current===q.id)return false;
        quizCommitRef.current=q.id;return true;
    };
    useLayoutEffect(()=>{quizCommitRef.current=null;completionPendingRef.current=false;},[currentIndex,currentMode,questions]);
    const handleOptionClick = (idx) => {
        // 如果是背题模式，或者已经作答过了，点击无效
        if (currentMode === 'memorize' || isAnswered) return;
        const currentQ = currentQuestion;
        if (!currentQ||currentQ.type === 'fill') return;
        // 多选题逻辑：点击只是选中/取消选中，不自动提交
        if (currentQ.type === 'multiple') {
            setSelectedIndices(prev =>
                prev.includes(idx)
                    ? prev.filter(i => i !== idx)
                    : [...prev, idx]
            );
        } else {
            // 单选/判断：点击立即执行提交逻辑
            submitAnswer([idx]);
        }
    };
    const normalizeAnswerIndices = (value) => {
        if (Array.isArray(value)) {
            return value.map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
        }
        if (value instanceof Set) {
            return Array.from(value).map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
        }
        if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
            return [value];
        }
        if (typeof value === 'string') {
            const letters = value.toUpperCase().match(/[A-H]/g);
            if (letters?.length) {
                return letters.map(ch => ch.charCodeAt(0) - 65);
            }
            const nums = value.split(/[^0-9]+/).map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
            return nums;
        }
        return [];
    };
    const appendHistoryEntry=entry=>{
        if(activeTrialSubject){
            if(!currentSubjectQids.has(entry.questionId))return;
            const safe={
                id:String(entry.id||crypto.randomUUID()).slice(0,80),
                questionId:entry.questionId,
                action:entry.action==='memorize'?'memorize':'answer',
                ...(typeof entry.isCorrect==='boolean'?{isCorrect:entry.isCorrect}:{}),
                ...(typeof entry.source==='string'?{source:entry.source.slice(0,32)}:{}),
                ...(entry.source==='exam-cram'&&typeof entry.exam==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.exam)?{exam:entry.exam}:{}),
                ...(typeof entry.objectiveCorrect==='boolean'?{objectiveCorrect:entry.objectiveCorrect}:{}),
                timestamp:entry.timestamp||new Date().toISOString()
            };
            updateTrialProgress(prev=>prev.history?.some(item=>item.id===safe.id)?prev:{...prev,history:[safe,...(prev.history||[])].slice(0,500)});
            return;
        }
        let safeEntry=entry;
        if(isPrivateQuestionId(entry.questionId)){
            const revision=activePrivateBankSummary?.questions?.find(question=>question.id===entry.questionId)?.answerChangedAtVersion;
            if(Number.isSafeInteger(Number(revision))&&Number(revision)>0)safeEntry={...safeEntry,answerRevisionVersion:Number(revision)};
            if(entry.action==='answer'&&typeof safeEntry.countMastered!=='boolean')safeEntry={...safeEntry,countMastered:true};
        }
        setHistory(prev=>prev.some(item=>item.id===safeEntry.id)?prev:[safeEntry,...prev]);
    };
    const applyResultStats = (questionId, isCorrect, {countMastered = true,source='practice'} = {}) => {
        const masteryEligible = !nonMasteryQuestionIds.has(questionId);
        if (!isCorrect) wrongGuide.showOnce();
        if(activeTrialSubject){
            if(!currentSubjectQids.has(questionId))return;
            if(masteryEligible&&source!=='smart-learning'&&source!=='exam-cram')recordPractice(trialUser,activeTrialSubject.learningSubject,questionId,isCorrect,!countMastered).catch(error=>console.warn('试用智能学习记录写入失败',error));
            setAnswerResults(prev=>({...prev,[questionId]:isCorrect?'correct':'wrong'}));
            updateTrialProgress(prev=>{
                const answers={...(prev.answers||{}),[questionId]:isCorrect?'right':'wrong'};
                const wrong=new Set(prev.wrong||[]),mastered=new Set(prev.mastered||[]),correctStreaks={...(prev.correctStreaks||{})};
                if(isCorrect){
                    wrong.delete(questionId);
                    if(masteryEligible&&countMastered){
                        const nextCount=(correctStreaks[questionId]||0)+1;
                        correctStreaks[questionId]=nextCount;
                        if(nextCount>=masterThreshold)mastered.add(questionId);
                    }
                }else if(masteryEligible){
                    wrong.add(questionId);mastered.delete(questionId);delete correctStreaks[questionId];
                }else{
                    wrong.add(questionId);
                }
                return {...prev,answers,wrong:[...wrong],mastered:[...mastered],correctStreaks};
            });
            return;
        }
        // Source-conflict questions do not feed automatic memory/mastery evidence.
        if (masteryEligible && selectedSubject&&source!=='smart-learning'&&source!=='exam-cram') recordPractice(currentUser, selectedSubject, questionId, isCorrect, !countMastered)
            .catch(err => console.warn('智能学习记录写入失败，原刷题记录不受影响', err));
        setBrushedIds(prev => new Set(prev).add(questionId));
        if (isCorrect) {
            setWrongIds(prev => {
                const n = new Set(prev);
                n.delete(questionId);
                return n;
            });
            if (masteryEligible && countMastered) {
                const nextCount = (correctStreaks[questionId] || 0) + 1;
                setCorrectStreaks(prev => ({...prev, [questionId]: nextCount}));
                if (nextCount >= masterThreshold) {
                    const wasAlreadyMastered = masteredIds.has(questionId);
                    setMasteredIds(prev => new Set(prev).add(questionId));
                    if (!wasAlreadyMastered && !hasSeenAutoMasterNotice()) {
                        markAutoMasterNoticeSeen();
                        setAutoMasterNotice({ type: 'master', threshold: masterThreshold });
                    }
                }
            }
            setAnswerResults(prev => ({...prev, [questionId]: 'correct'}));
        } else {
            if (masteryEligible) {
                const wasMastered = masteredIds.has(questionId);
                setMasteredIds(prev => {
                    const n = new Set(prev);
                    n.delete(questionId);
                    return n;
                });
                if (wasMastered && !hasSeenAutoUnmasterNotice()) {
                    markAutoUnmasterNoticeSeen();
                    setAutoMasterNotice({ type: 'unmaster', threshold: masterThreshold });
                }
                setCorrectStreaks(prev => {
                    if (!prev[questionId]) return prev;
                    const next = {...prev};
                    delete next[questionId];
                    return next;
                });
            }
            setWrongIds(prev => new Set(prev).add(questionId));
            setAnswerResults(prev => ({...prev, [questionId]: 'wrong'}));
        }
    };
    // ✅ 优化版：提交答案 (移除冗余加载逻辑)
    const submitAnswer = (finalSelection = selectedIndices) => {
        const normalizedSelection = normalizeAnswerIndices(finalSelection);
        if (normalizedSelection.length === 0) return;
        const currentQ = currentQuestion;
        if(!claimQuizAnswer(currentQ))return;
        const correctSet = new Set(normalizeAnswerIndices(currentQ.rawAnswer));
        const userSet = new Set(normalizedSelection);
        const isCorrect = correctSet.size === userSet.size && [...correctSet].every(x => userSet.has(x));
        const answerText = [...normalizedSelection].sort((a,b)=>a-b).map(i=>String.fromCharCode(65+i)).join('');
        setIsAnswered(true);
        setSelectedIndices(normalizedSelection);
        setSelectedByQuestion(prev=>({...prev,[currentQ.id]:normalizedSelection}));
        setShowExplanation(true);
        applyResultStats(currentQ.id,isCorrect);
        submitQuestionResult(currentQ.id,isCorrect,currentQ.question,currentQ.category,answerText);
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQ.id,...hanziHistoryRevision(currentQ.id),
            ...(!isPrivateQuestionId(currentQ.id)?{questionTitle:currentQ.question}:{}),
            action:'answer',isCorrect,
            ...(!isPrivateQuestionId(currentQ.id)?{userAnswer:answerText}:{}),
            ...(!isPrivateQuestionId(currentQ.id)&&!isCorrect&&['single','multiple'].includes(currentQ.type)?{wrongOptionTexts:wrongSelectionTexts(currentQ,normalizedSelection)}:{}),
            timestamp:new Date().toISOString()
        });
    };
    const submitFillAnswer = ({usedHint = false} = {}) => {
        if (isAnswered) return;
        const currentQ = currentQuestion;
        if (!currentQ) return;
        const blanks = parseFillAnswer(currentQ.options?.[0], currentQ.question);
        const inputs = blanks.map((_,i)=>String(fillInputs[i]||'').trim());
        if(inputs.every(v=>!v)||!claimQuizAnswer(currentQ))return;
        const {isCorrect}=gradeFill(inputs,blanks);
        const answerText=inputs.join('；');
        setIsAnswered(true);setFillInputs(inputs);
        setFillInputsByQuestion(prev=>({...prev,[currentQ.id]:inputs}));
        setSelectedIndices([]);setSelectedByQuestion(prev=>({...prev,[currentQ.id]:[]}));
        setShowExplanation(true);
        applyResultStats(currentQ.id,isCorrect,{countMastered:!usedHint});
        submitQuestionResult(currentQ.id,isCorrect,currentQ.question,currentQ.category,'Unknown');
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQ.id,...hanziHistoryRevision(currentQ.id),
            ...(!isPrivateQuestionId(currentQ.id)?{questionTitle:currentQ.question}:{}),
            action:'answer',isCorrect,countMastered:!usedHint,
            ...(!isPrivateQuestionId(currentQ.id)?{userAnswer:answerText.slice(0,200)}:{}),
            timestamp:new Date().toISOString()
        });
    };
    const handleMemorizeCheck = () => {
        if(completionPendingRef.current||!currentQuestion)return;
        if(activeTrialSubject){
            updateTrialProgress(prev=>({...prev,memorized:[...new Set([...(prev.memorized||[]),currentQuestion.id])]}));
        }else{
            setMemorizedIds(prev=>new Set(prev).add(currentQuestion.id));
        }
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQuestion.id,...hanziHistoryRevision(currentQuestion.id),
            ...(!isPrivateQuestionId(currentQuestion.id)?{questionTitle:currentQuestion.question}:{}),
            action:'memorize',timestamp:new Date().toISOString()
        });
        nextQuestion();
    };
    const startMode = (mode) => {
        const action = () => {
            setCurrentMode(mode);
            if (mode !== currentMode) {
                setSelectedIndices([]);
                setSelectedByQuestion({});
                setFillInputsByQuestion({});
                setFillInputs([]);
                setIsAnswered(false);
                setShowExplanation(false);
            }
        };
        runTransition(action);
    };
    const changeQuestion = (idx) => {
        if(completionPendingRef.current||idx<0||idx>=questions.length)return;
        const q = questions[idx];
        const qid = q?.id;
        const restored = qid ? (selectedByQuestion[qid] || []) : [];
        const restoredFill = qid ? (fillInputsByQuestion[qid] || []) : [];
        const answered = qid ? Object.prototype.hasOwnProperty.call(answerResults, qid) : false;
        setCurrentIndex(idx);
        setSelectedIndices(restored);
        setFillInputs(restoredFill);
        setIsAnswered(answered);
        setShowExplanation(answered);
    };
    const nextQuestion = () => {
        if(completionPendingRef.current||!questions[currentIndex])return;
        if (currentIndex < questions.length - 1) changeQuestion(currentIndex + 1);
        else {
            completionPendingRef.current=true;
            cancelSessionSaveRef.current?.();
            const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
            const results=questions.map(q=>answerResults[q.id]);
            const correct=results.filter(v=>v==='correct').length;
            const wrong=results.filter(v=>v==='wrong').length;
            runTransition(() => {
                setStudyCompletion({total:questions.length,correct,wrong,memorize:currentMode==='memorize'});
                setSubjectLastSession(targetSubjectId, null);
                setQuestions([]);
                setCurrentIndex(0);
                setCurrentMode('dashboard');
            });
        }
    };
    const prevQuestion = () => {
        if (currentIndex > 0) changeQuestion(currentIndex - 1);
    };
    const exitToDashboard = () => {
        if(completionPendingRef.current)return;
        cancelSessionSaveRef.current?.();
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        const persistable = shouldPersistSession({
            mode: currentMode,
            questions,
            currentIndex,
            answerResults
        });
        const snapshot = persistable ? {
            subjectId: targetSubjectId,
            mode: currentMode,
            questions,
            currentIndex,
            quizConfig,
            answerResults,
            selectedByQuestion,
            fillInputsByQuestion,
            updatedAt: Date.now()
        } : null;
        runTransition(() => {
            setSubjectLastSession(targetSubjectId, snapshot);
            setCurrentMode('dashboard');
        });
    };
    // Deliberately reveal an unattempted objective answer as a failed recall, not a silent skip.
    const revealQuizAnswer=()=>{
        const q=currentQuestion;
        if(!q||q.type==='big'||!claimQuizAnswer(q))return;
        const answer='忘记了';
        const id=crypto.randomUUID();
        setIsAnswered(true);setShowExplanation(true);
        setSelectedByQuestion(prev=>({...prev,[q.id]:selectedIndices}));
        if(q.type==='fill')setFillInputsByQuestion(prev=>({...prev,[q.id]:fillInputs}));
        applyResultStats(q.id,false);
        submitQuestionResult(q.id,false,q.question,q.category,answer,id);
        appendHistoryEntry({id,questionId:q.id,...hanziHistoryRevision(q.id),...(!isPrivateQuestionId(q.id)?{questionTitle:q.question,userAnswer:answer}:{}),action:'answer',isCorrect:false,timestamp:new Date().toISOString()});
    };
    // Window listener only while a regular practice screen is active; smart learning owns its keys.
    useEffect(()=>{
        if(!active||!['quiz','memorize','mistakes','favorites'].includes(currentMode)||!currentQuestion||showLoginScreen||showUploadModal||showAiModal||showApiSettingsModal||showResetModal||showUpdateModal||selectorModal.open||viewingRankQuestion)return;
        const onKey=e=>{
            if(completionPendingRef.current||ignoreQuizShortcut(e))return;
            const q=currentQuestion;
            const action=quizShortcutAction(e.key,{mode:currentMode,type:q.type,answered:isAnswered,selectedCount:selectedIndices.length,optionCount:q.options?.length||0,canGoBack:currentIndex>0});
            if(!action)return;
            // Keep Enter/Space activation for non-answer controls reached with Tab.
            const focused=e.target?.closest?.('button,a[href],[role="button"]');
            if((e.key===' '||e.key==='Enter')&&focused&&!focused.hasAttribute('data-quiz-option')&&!focused.hasAttribute('data-quiz-action'))return;
            e.preventDefault();
            switch(action.type){
                case 'exit':exitToDashboard();break;
                case 'previous':prevQuestion();break;
                case 'next':nextQuestion();break;
                case 'memorize':handleMemorizeCheck();break;
                case 'option':handleOptionClick(action.index);break;
                case 'submit':submitAnswer();break;
                case 'submit-fill':document.querySelector('[data-quiz-fill-submit]:not([disabled])')?.click();break;
                case 'reveal':revealQuizAnswer();break;
            }
        };
        window.addEventListener('keydown',onKey);
        return ()=>window.removeEventListener('keydown',onKey);
    });
    const resetSubjectWorkspace = (nextSubjectId = null, animate = true) => {
        cancelSessionSaveRef.current?.();
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        if (targetSubjectId && shouldPersistSession({
            mode: currentMode,
            questions,
            currentIndex,
            answerResults
        })) {
            setSubjectLastSession(targetSubjectId, {
                subjectId: targetSubjectId,
                mode: currentMode,
                questions,
                currentIndex,
                quizConfig,
                answerResults,
                selectedByQuestion,
                fillInputsByQuestion,
                updatedAt: Date.now()
            });
        }
        const reset = () => {
            setSelectedSubject(nextSubjectId);
            setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);trialCurrentQuestionIdRef.current=null;
            setAllQuestionBank({});
            setBankStatus('idle');
            setCurrentMode('dashboard');
            setQuestions([]);
            setCurrentIndex(0);
            setAnswerResults({});
            setSelectedByQuestion({});
            setFillInputsByQuestion({});
            setSelectedIndices([]);
            setFillInputs([]);
            setIsAnswered(false);
            setShowExplanation(false);
            setIsSearchOpen(false);
            setShowSearchResults(false);
            setSearchKeyword('');
            setSearchResults([]);
            setSearchFilters({ lectureId: 0, type: 'all', includeAnswered: true, includeUnanswered: true, onlyFavorites: false });
            setErrorMsg(null);
            setQuizConfig(prev => ({ ...prev, lectureId: 0 }));
        };
        if (animate === false) reset(); else runTransition(reset);
    };
    const switchSubject = (animate = true) => resetSubjectWorkspace(null, animate);
    const selectBank = (nextId) => {
        if (!nextId || nextId === selectedSubject) return;
        resetSubjectWorkspace(nextId, true);
    };
    const quickSwitchBanks = useMemo(() => {
        let overrides = {};
        let sortOrder = [];
        try {
            const rawOverrides = localStorage.getItem('hf_subject_overrides');
            if (rawOverrides) overrides = JSON.parse(rawOverrides) || {};
        } catch { /* 本地存储不可用时使用默认名称 */ }
        try {
            const rawOrder = localStorage.getItem('hf_subject_sort_order');
            if (rawOrder) sortOrder = JSON.parse(rawOrder) || [];
        } catch { /* 本地存储不可用时使用默认排序 */ }
        const isGuest = !currentUser;
        let list = allSubjects
            .filter(s => s.isCustom || (!isGuest && isMyBank(s, bankChoices)))
            .map(s => {
                const override = overrides[s.id] || {};
                return {
                    ...s,
                    name: override.name || s.name,
                    shortName: override.shortName || s.shortName,
                };
            });
        if (Array.isArray(sortOrder) && sortOrder.length > 0) {
            const orderMap = Object.fromEntries(sortOrder.map((id, index) => [id, index]));
            list.sort((a, b) => (orderMap[a.id] ?? 999) - (orderMap[b.id] ?? 999));
        } else {
            list.sort((a, b) => {
                const timeA = a.lastBrushedTime ? new Date(a.lastBrushedTime).getTime() : 0;
                const timeB = b.lastBrushedTime ? new Date(b.lastBrushedTime).getTime() : 0;
                return timeB - timeA;
            });
        }
        if (currentSubject && !list.some(s => s.id === currentSubject.id)) {
            const override = overrides[currentSubject.id] || {};
            list = [{
                ...currentSubject,
                name: override.name || currentSubject.name,
                shortName: override.shortName || currentSubject.shortName,
            }, ...list];
        }
        return list.map(s => ({
            id: s.id,
            name: s.shortName || s.name,
            fullName: s.name,
            isCustom: Boolean(s.isCustom),
            privateBank: Boolean(s.privateBank),
        }));
    }, [allSubjects, bankChoices, currentUser, currentSubject]);
    const activeQuickBank = quickSwitchBanks.find(bank => bank.id === (currentSubject?.id || selectedSubject));
    useLayoutEffect(() => {
        if ((inSquare || !active) && selectedSubject) switchSubject(false);
        if (!active) {
            setShowUploadModal(false);setShowAiModal(false);setShowApiSettingsModal(false);
            if(selectorResolveRef.current)closeSubjectSelectorModal(null);
        }
    }, [inSquare, active]);
    const handledRestoreKeyRef = useRef(null);
    useLayoutEffect(() => {
        const restoreId = locationState?.restoreSubjectId;
        if (!active || pathname !== '/' || !restoreId || handledRestoreKeyRef.current === locationKey) return;
        if (!allSubjects.some(subject => subject.id === restoreId)) return;
        handledRestoreKeyRef.current = locationKey;
        resetSubjectWorkspace(restoreId, false);
        navigate('/', { replace: true, state: null });
    }, [active, pathname, locationState, locationKey, allSubjects, navigate]);
    // 内置题库已有内容版本校验，升级时无需逐个清空本地版本。
    const handleAppRefresh = () => forceAppReload({reuseAssets:true});
    const startPrivateBankTrial=({bank,bankData,rows,progress,snapshotKey})=>{
        if(!bank?.bankId||!Array.isArray(rows)||!rows.length||rows.length>30||!snapshotKey)return;
        const grouped=bankData&&Object.keys(bankData).length?bankData:rows.reduce((result,q)=>{(result[q.lectureId]??=[]).push(q);return result;},{});
        const chapterOptions=[...new Map(rows.map(q=>[q.lectureId,{id:q.lectureId,name:q.category||('章节 '+q.lectureId)}])).values()];
        const subject={
            ...bank,
            id:'trial-'+bank.bankId,
            bankId:bank.bankId,
            isCustom:true,
            privateBank:false,
            trialOnly:true,
            snapshotKey,
            learningSubject:'custom_trial_'+bank.bankId+'_'+snapshotKey,
            questionBank:grouped,
            lectures:chapterOptions.map(ch=>({id:ch.id,name:ch.name})),
            questionCount:rows.length,
            fullQuestionCount:Number(bank.questionCount)||rows.length,
            trialCount:rows.length
        };
        const localProgress=writePrivateBankTrialProgress(bank.bankId,currentUser?.id,progress||readPrivateBankTrialProgress(bank.bankId,currentUser?.id));
        if(currentUser?.id&&JSON.stringify(readPrivateBankTrialProgress(bank.bankId,currentUser.id))===JSON.stringify(localProgress))writePrivateBankTrialProgress(bank.bankId,null,emptyPrivateBankTrialProgress());
        trialCurrentQuestionIdRef.current=null;
        setTrialSubject(subject);setTrialProgress(localProgress);setShowTrialUnlock(false);setTrialUnlockContext(null);
        runTransition(()=>{
            setSelectedSubject(subject.id);setAllQuestionBank({});setBankStatus('idle');
            setCurrentMode('dashboard');setQuestions([]);setCurrentIndex(0);setAnswerResults({});
            setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);
            setIsAnswered(false);setShowExplanation(false);setSearchKeyword('');setSearchResults([]);
            setShowSearchResults(false);setIsSearchOpen(false);setViewingRankQuestion(null);
            setQuizConfig({lectureId:0,count:20,type:'all',filter:'all'});setSearchFilters({lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false});
            if (inSquare) navigate('/', {replace:true, flushSync:true});
        });
    };
    const resumeTrialAfterUnlock=(raw,resume)=>{
        if(!currentUser?.id||!raw?.bankId)return;
        addPrivateSubject(raw);
        pendingTrialResumeRef.current={...resume,subjectId:'private-'+raw.bankId,uid:String(currentUser.id)};
        trialCurrentQuestionIdRef.current=null;
        setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);
        setTrialLearningResume(null);setCurrentMode('dashboard');setBankStatus('idle');setAllQuestionBank({});
        setQuestions([]);setCurrentIndex(0);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setViewingRankQuestion(null);setSearchResults([]);setShowSearchResults(false);setIsSearchOpen(false);
        setSelectedSubject('private-'+raw.bankId);
        if (inSquare) navigate('/', {replace:true, flushSync:true});
    };
    const openTrialUnlock=context=>{
        if(!activeTrialSubject)return;
        const supplied=context&&typeof context.mode==='string'?context:{};
        const mode=supplied.mode||(isSearchOpen&&showSearchResults?'search':currentMode==='smart-learning'?'smart-learning':currentMode==='browse'?'browse':'practice');
        const fallbackQuestionId=currentMode==='smart-learning'?trialCurrentQuestionIdRef.current:(['quiz','memorize','mistakes','favorites'].includes(currentMode)?questions[currentIndex]?.id:null);
        const questionId=supplied.questionId??fallbackQuestionId??null;
        setTrialUnlockContext({
            ...supplied,
            mode,
            questionId,
            ...(mode==='search'?{keyword:supplied.keyword??searchKeyword,filters:supplied.filters??searchFilters}:{})
        });
        setShowTrialUnlock(true);
    };
    const logout = () => {
        if (!window.confirm('确定要退出当前账号登录吗？')) return;
        api.logout();
        setCurrentUser(null);
        setShowLoginScreen(false);
        if (selectedSubject) switchSubject(false);
    };
    const appNavActions = {
        refresh: handleAppRefresh,
        account: { user: currentUser, login: () => setShowLoginScreen(true), logout },
    };
    const appNavLeadActions = <NavDataMenu dataMenu={{
        sync: () => handleManualSync(),
        restore: () => handleManualRestore(),
        exportData: handleExportProgress,
        importData: () => importInputRef.current?.click(),
        syncing: syncStatus === 'uploading',
        restoring: syncStatus === 'downloading',
        cloudSync: Boolean(currentUser?.privacy?.cloudSync),
    }} />;
    const renderBankSquare = (visible) => (
        <BankSquare active={visible} navActions={appNavActions} navLeadActions={appNavLeadActions} key={String(currentUser?.id ?? 'guest')} subjects={squareSubjects}
                choices={bankChoices} isGuest={!currentUser} onChange={changeBank}
                onRequireLogin={() => setShowLoginScreen(true)} onUnlockPrivateBank={addPrivateSubject}
                onTrialStart={startPrivateBankTrial}
                onTrialResume={resumeTrialAfterUnlock}
                currentUser={currentUser} customSubjects={customSubjects}
                initialContribution={routeParams.get('subject') || ''} extensionContribution={routeParams.get('contribute') === 'extension'}>
            {visible && renderSubjectSelectionModal()}
        </BankSquare>
    );
    const renderSubjectSelector = () => (
        <>
            <SubjectSelector
                key={String(currentUser?.id ?? 'guest')}
                allSubjects={allSubjects}
                announcements={announcements}
                showUploadModal={showUploadModal}
                setShowUploadModal={setShowUploadModal}
                showAiModal={showAiModal}
                setShowAiModal={setShowAiModal}
                showApiSettingsModal={showApiSettingsModal}
                setShowApiSettingsModal={setShowApiSettingsModal}
                setSelectedSubject={(id) => {
                    runTransition(() => {
                        setSelectedSubject(id);
                        setBankStatus('idle');
                        setAllQuestionBank({});
                    });
                }}
                handleDeleteCustomSubject={handleDeleteCustomSubject}
                customSubjects={customSubjects}
                setCustomSubjects={setCustomSubjects}
                safeSet={safeSet}
                getBankCacheKey={getBankCacheKey}
                currentUser={currentUser}
                onForceRefresh={handleAppRefresh}
                onRequireLogin={() => setShowLoginScreen(true)}
                bankChoices={bankChoices}
                changeBank={changeBank}
                navActions={appNavActions}
                navLeadActions={appNavLeadActions}
                onlineCount={onlineCount}
                siteMetrics={siteMetrics}
                showStarNotice={starNotice.show}
                onDismissStarNotice={starNotice.close}
            />
            {renderSubjectSelectionModal()}
        </>
    );
    const openMobilePracticeFilters = () => {
        setMobileDraftQuizConfig({...quizConfig});
        setMobileDraftThreshold(masterThreshold);
        setMobileDraftCustomThreshold(String(masterThreshold));
        setShowMobilePracticeFilters(true);
    };
    const applyMobilePracticeFilters = () => {
        if (!mobileDraftQuizConfig) return;
        setQuizConfig({...mobileDraftQuizConfig});
        const parsedThreshold = Number.parseInt(mobileDraftCustomThreshold, 10);
        handleMasterThresholdChange(Number.isFinite(parsedThreshold) && parsedThreshold >= 1 ? parsedThreshold : mobileDraftThreshold);
        setShowMobilePracticeFilters(false);
    };
    const renderQuestionCountPicker = (config,setConfig,id,wrapOnMobile=false) => {
        const update=patch=>setConfig(previous=>({...((previous||config)),...patch}));
        return (
            <>
                <Segmented
                    label="题目数量"
                    value={config.count}
                    onChange={count=>update({count})}
                    wrapOnMobile={wrapOnMobile}
                    options={[10,20,50,'all','custom'].map(value=>({value,label:value==='all'?'全部':value==='custom'?'自定义':value}))}
                />
                {config.count==='custom'&&(
                    <div className="mt-2 flex items-center gap-2">
                        <label htmlFor={id} className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">自定义题量</label>
                        <input
                            id={id}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            max="10000"
                            step="1"
                            value={config.customCount??20}
                            onChange={event=>update({customCount:event.target.value})}
                            className="h-9 w-28 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-950"
                            aria-label="自定义题目数量"
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">道</span>
                    </div>
                )}
            </>
        );
    };
    const renderQuestionTypePicker = (config,setConfig,wrapOnMobile=false) => {
        const selected=normalizeQuizQuestionTypes(config.type);
        const allSelected=selected.length===QUIZ_QUESTION_TYPE_VALUES.length;
        const update=value=>setConfig(previous=>{
            const current=previous||config;
            return {...current,type:toggleQuizQuestionType(value,current.type)};
        });
        const options=[{value:'all',label:'全部'},...QUIZ_QUESTION_TYPES];
        return (
            <div role="group" aria-label="题目类型" className={cn(SEGMENT_TRACK,wrapOnMobile&&'flex-wrap md:flex-nowrap')}>
                {options.map(option=>{
                    const active=option.value==='all'?allSelected:selected.includes(option.value);
                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={()=>update(option.value)}
                            className={segmentedItem(active,cn(wrapOnMobile?'basis-1/3 md:basis-0 md:flex-1':'flex-1'))}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
        );
    };
    const mobileQuizCountLabel = quizConfig.count === 'all' ? '全部题目' : quizConfig.count === 'custom' ? `${quizConfig.customCount || '自定义'} 道题` : `${quizConfig.count} 道题`;
    const selectedQuizTypes=normalizeQuizQuestionTypes(quizConfig.type);
    const mobileQuizTypeLabel = selectedQuizTypes.length===QUIZ_QUESTION_TYPE_VALUES.length
        ? '全部题型'
        : selectedQuizTypes.length
            ? QUIZ_QUESTION_TYPES.filter(item=>selectedQuizTypes.includes(item.value)).map(item=>item.label).join('、')
            : '未选题型';
    const mobileQuizFilterLabel = ({all:'随机',new:'未做',unmastered:'未掌握',mastered:'已掌握',wrong:'错题',favorite:'收藏'})[quizConfig.filter] || '随机';
    const renderDashboard = () => (
        <div className="flex flex-1 flex-col">
            <PageNav
                activeTab="/square" onHome={switchSubject} navActions={appNavActions}
                currentBank={{
                    id: currentSubject?.id || selectedSubject,
                    name: activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name || '刷题系统',
                    fullName: activeQuickBank?.fullName || currentSubject?.name,
                    banks: quickSwitchBanks,
                    onSelect: selectBank,
                    onBack: switchSubject,
                }}
                actions={<DashboardNavActions syncMsg={syncMsg} syncStatus={syncStatus} currentUser={currentUser} onToggleSearch={() => setIsSearchOpen(!isSearchOpen)} />}
            />
            <div style={{ viewTransitionName: `card-${selectedSubject}` }} className="min-h-0 flex-1">
            <DashboardPage
            header={
                <>
                    <h1 className="sr-only">{currentSubject?.name || currentSubject?.shortName || '刷题系统'}</h1>
                    <DashboardMeta className="mb-2 shrink-0" contributor={currentSubject?.contributor} syncMsg={syncMsg} syncStatus={syncStatus} />
                </>
            }
            searchPanel={
                <>
                    <DashboardSearchPanel
                        open={isSearchOpen}
                        searchKeyword={searchKeyword}
                        setSearchKeyword={setSearchKeyword}
                        searchFilters={searchFilters}
                        setSearchFilters={setSearchFilters}
                        chapterOptions={getSubjectChapterOptions(currentSubject)}
                        performSearch={performSearch}
                        searchResults={searchResults}
                        showSearchResults={showSearchResults}
                        setSearchResults={setSearchResults}
                        setShowSearchResults={setShowSearchResults}
                        openSearchQuestion={openSearchQuestion}
                        setIsSearchOpen={setIsSearchOpen}
                        favoriteIds={effectiveFavoriteIds}
                        privateBankProvider={activePrivateBankProvider}
                        mobileOnly
                    />
                    <DashboardSearchPanel
                        open={isSearchOpen}
                        searchSectionRef={searchSectionRef}
                        searchKeyword={searchKeyword}
                        setSearchKeyword={setSearchKeyword}
                        searchFilters={searchFilters}
                        setSearchFilters={setSearchFilters}
                        chapterOptions={getSubjectChapterOptions(currentSubject)}
                        performSearch={performSearch}
                        searchResults={searchResults}
                        showSearchResults={showSearchResults}
                        setSearchResults={setSearchResults}
                        setShowSearchResults={setShowSearchResults}
                        openSearchQuestion={openSearchQuestion}
                        setIsSearchOpen={setIsSearchOpen}
                        favoriteIds={effectiveFavoriteIds}
                        privateBankProvider={activePrivateBankProvider}
                        desktopOnly
                    />
                    {activeTrialSubject&&isSearchOpen&&<PrivateBankUnlockGate label="解锁全部题库，获取更多搜索结果" onUnlock={()=>openTrialUnlock({mode:'search',keyword:searchKeyword,filters:searchFilters})}/>}
                </>
            }
            resetModal={
                <ResetConfirmModal
                    open={showResetModal}
                    currentUser={currentUser}
                    trialMode={!!activeTrialSubject}
                    onCancel={() => setShowResetModal(false)}
                    onConfirm={performReset}
                />
            }
        >
            <DashboardMainContentShell>
                    {activeTrialSubject&&<section className="lg:col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">免费试用</span><strong className="text-sm text-indigo-950 dark:text-indigo-100">当前体验 {activeTrialSubject.trialCount} 道固定试用题</strong></div><p className="mt-1 text-xs leading-relaxed text-indigo-800/80 dark:text-indigo-200/80">完整题库共 {activeTrialSubject.fullQuestionCount} 道；搜索、学习、错题和速览均只在试用题范围内运行。试用进度保存在本机，解锁后可迁移。</p></div>
                        <div className="flex shrink-0 flex-wrap gap-2"><button type="button" onClick={()=>openTrialUnlock({mode:'dashboard'})} className="min-h-9 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700">解锁完整题库</button><button type="button" onClick={switchSubject} className="min-h-9 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200">退出试用</button></div>
                    </section>}
                    {!activeTrialSubject && <div className="flex flex-col gap-3 lg:col-span-12">
                    <CloudSyncNotice user={currentUser}/>
                    {announcements.filter(announcement =>
                        announcement.placement === 'banner' &&
                        (!announcement.courseId || announcement.courseId === selectedSubject)
                    ).map(announcement => (
                        <AnnouncementBanner key={announcement.id} announcement={announcement}>
                            {announcement.showHanziChanges && selectedSubject === 'cql-hanzi' && (
                                    <details className="rounded-xl border border-amber-200 p-3 dark:border-amber-900/60">
                                        <summary className="cursor-pointer text-sm font-bold text-amber-900 dark:text-amber-200">答案变更 · {hanziNoticeChanges.length} 道（已学过 {hanziNoticeChanges.filter(c=>hanziRevisionSeen(c.questionId)).length} 道）</summary>
                                        <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">仅列出正确答案实际变化的题目；旧版冲突题仅在有学习记录证明曾接触该版本时显示。</p>
                                        <div className="mt-3 space-y-2">
                                          {[...hanziNoticeChanges].sort((a,b)=>Number(hanziRevisionSeen(b.questionId))-Number(hanziRevisionSeen(a.questionId))).map(c=><article key={c.questionId} className="rounded-lg border border-amber-200/60 p-3 text-xs leading-6 text-amber-900 dark:border-amber-900/50 dark:text-amber-100">
                                            {hanziRevisionSeen(c.questionId)&&<p className="font-bold text-rose-700 dark:text-rose-300">此前已学习 · 请重点复核</p>}
                                            <p className="font-semibold">{c.question}</p><p>旧版：{c.oldAnswer}</p><p>新版：<strong>{c.newAnswer}</strong>{c.legacyQuestionId?'（旧版冲突答案）':''}</p>
                                          </article>)}
                                        </div>
                                    </details>
                            )}
                        </AnnouncementBanner>
                    ))}
                    </div>}
                    {/* 左侧主内容：先选学习方式，再调整练习设置 */}
                    <div className="flex flex-col gap-4 lg:col-span-8">
                        <section className="rounded-card border border-slate-200/80 bg-white p-4 shadow-lg shadow-slate-200/60 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Settings size={20} aria-hidden="true"/></span>
                                <div className="min-w-0">
                                    <h2 className="text-lg font-semibold leading-7 text-slate-950 dark:text-slate-50">开始新的练习</h2>
                                    <p className="text-[13px] leading-5 text-slate-600 dark:text-slate-400">自定义你的刷题计划</p>
                                    {currentSubject?.privateBank&&bankStatus==='ready'&&privateBankAccessMode&&(
                                        <p className={cn('mt-1 text-[11px] leading-4',privateBankAccessMode.mode==='offline'?'text-amber-700 dark:text-amber-300':'text-emerald-700 dark:text-emerald-300')}>
                                            {privateBankAccessMode.versionChanged
                                                ?'题库已有新版本 · 当前练习不受影响，下次进入需联网更新'
                                                :privateBankAccessMode.serverAccessRevoked
                                                    ?'当前练习继续可用 · 下次进入需重新联网授权'
                                                    :privateBankAccessMode.mode==='offline'
                                                        ?(privateBankAccessMode.checking?'离线题库已就绪 · 正在后台验证授权':'离线学习 · 授权有效至 ')+privateBankOfflineTime(privateBankAccessMode.expiresAt)
                                                        :privateBankAccessMode.offlineReady?'在线已验证 · 离线授权至 '+privateBankOfflineTime(privateBankAccessMode.expiresAt):'在线已验证 · 本机离线存储暂不可用'}
                                        </p>
                                    )}
                                </div>
                            </div>
                            {bankStatus === 'loading' && (
                                <div className="mt-4" role="status">
                                    <div className="mb-1.5 flex items-center justify-between text-[13px]">
                                        <span className="text-slate-600 dark:text-slate-400">{bankProgress}</span>
                                        <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">{bankProgressIndeterminate?'处理中':`${bankPercent}%`}</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[.06] dark:bg-white/10">
                                        <div className={cn('h-full rounded-full bg-blue-600 dark:bg-blue-400', bankProgressIndeterminate?'qbank-loading-sweep':'transition-[width] duration-300 ease-out')} style={bankProgressIndeterminate?undefined:{width:`${bankPercent}%`}}/>
                                    </div>
                                </div>
                            )}
                            {bankStatus === 'error' && errorMsg && (
                                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">{errorMsg}</p>
                            )}
                            <div data-dashboard-config className="mt-5 hidden grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid md:grid-cols-2 md:gap-5 dark:border-slate-800">
                                <div className="md:col-span-2">
                                    <label htmlFor="quiz-lecture-select" className={FIELD_LABEL}>题库章节</label>
                                    <select id="quiz-lecture-select" value={quizConfig.lectureId} onChange={e => setQuizConfig({
                                        ...quizConfig,
                                        lectureId: Number(e.target.value)
                                    })} className={SELECT_CLASS}>
                                        <option value={0}>📚 综合练习 (所有章节)</option>
                                        {getSubjectChapterOptions(currentSubject).map(l => <option key={l.id} value={l.id}>{l.name} ({activePrivateBankSummary?.chapters.find(ch=>Number(ch.id)===Number(l.id))?.count ?? allQuestionBank[l.id]?.length ?? 0}题)</option>)}
                                    </select>
                                </div>
                                <div>
                                    <div className={FIELD_LABEL}>题目数量</div>
                                    {renderQuestionCountPicker(quizConfig,setQuizConfig,'quiz-count-custom-desktop')}
                                </div>
                                <div>
                                    <div className={FIELD_LABEL}>题目类型</div>
                                    {renderQuestionTypePicker(quizConfig,setQuizConfig)}
                                </div>
                                <div className="md:col-span-2">
                                    <div className={FIELD_LABEL}>模式</div>
                                    <Segmented wrapOnMobile label="模式" value={quizConfig.filter} onChange={filter => setQuizConfig({...quizConfig, filter})} options={[
                                        {v:'all',l:'随机'},{v:'new',l:'未做'},{v:'unmastered',l:'未掌握'},{v:'mastered',l:'已掌握'},{v:'wrong',l:'错题'},{v:'favorite',l:'收藏'},
                                    ].map(m => ({value:m.v, label:m.l}))}/>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                        <label htmlFor="master-threshold-input" id="master-threshold-label" className={cn(FIELD_LABEL, 'mb-0')}>自动掌握阈值</label>
                                        <span id="master-threshold-help" className="text-[13px] text-slate-600 dark:text-slate-400">连续答对 {masterThreshold} 遍自动掌握（答错重置）</span>
                                    </div>
                                    <div role="group" aria-labelledby="master-threshold-label" className={cn(SEGMENT_TRACK, 'mt-2 flex-wrap')}>
                                        {[1, 2, 3, 5].map(n => (
                                            <button key={n} type="button" onClick={() => handleMasterThresholdChange(n)} aria-pressed={masterThreshold === n}
                                                    className={segmentedItem(masterThreshold === n, cn('flex-1', masterThreshold === n && '!text-emerald-700 dark:!text-emerald-400'))}>
                                                {n === 2 ? '2遍(默认)' : `${n}遍`}
                                            </button>
                                        ))}
                                        <div className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">自定义</span>
                                            <input
                                                id="master-threshold-input"
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                maxLength={2}
                                                aria-describedby="master-threshold-help"
                                                value={customThresholdInput}
                                                onChange={(e) => {
                                                    const digits = e.target.value.replace(/[^0-9]/g, '');
                                                    setCustomThresholdInput(digits);
                                                    if (digits) {
                                                        const parsed = Number.parseInt(digits, 10);
                                                        if (parsed >= 1) {
                                                            const clamped = clampMasterThreshold(parsed);
                                                            saveMasterThreshold(clamped);
                                                            setMasterThreshold(clamped);
                                                        }
                                                    }
                                                }}
                                                onBlur={() => handleMasterThresholdChange(customThresholdInput)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleMasterThresholdChange(customThresholdInput);
                                                        e.currentTarget.blur();
                                                    }
                                                }}
                                                className="w-10 border-b border-slate-300 bg-transparent text-center text-base font-bold text-slate-800 outline-none focus:border-green-500 dark:border-slate-700 dark:text-slate-100"
                                            />
                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">遍</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-4 space-y-3 md:hidden">
                                <div>
                                    <label htmlFor="quiz-lecture-select-mobile" className={FIELD_LABEL}>题库章节</label>
                                    <select id="quiz-lecture-select-mobile" value={quizConfig.lectureId} onChange={e => setQuizConfig({...quizConfig, lectureId:Number(e.target.value)})} className={SELECT_CLASS}>
                                        <option value={0}>📚 综合练习（所有章节）</option>
                                        {getSubjectChapterOptions(currentSubject).map(l => <option key={l.id} value={l.id}>{l.name} ({activePrivateBankSummary?.chapters.find(ch=>Number(ch.id)===Number(l.id))?.count ?? allQuestionBank[l.id]?.length ?? 0}题)</option>)}
                                    </select>
                                </div>
                                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700 dark:bg-slate-950/45">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">当前练习条件</span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">可随时调整</span>
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        {[mobileQuizCountLabel,mobileQuizTypeLabel,mobileQuizFilterLabel,`自动掌握 ${masterThreshold} 遍`].map(label => (
                                            <span key={label} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">{label}</span>
                                        ))}
                                    </div>
                                    <button type="button" onClick={openMobilePracticeFilters} className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-300">
                                        <Settings size={16} aria-hidden="true"/>调整筛选条件
                                    </button>
                                </div>
                            </div>
                            {showMobilePracticeFilters && (
                                <div className="fixed inset-0 z-[150] flex items-end bg-slate-950/55 backdrop-blur-[2px] md:hidden" onClick={() => setShowMobilePracticeFilters(false)}>
                                    <section role="dialog" aria-modal="true" aria-labelledby="mobile-practice-filter-title" className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={event => event.stopPropagation()}>
                                        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
                                            <div className="min-w-0">
                                                <h3 id="mobile-practice-filter-title" className="text-base font-bold text-slate-900 dark:text-slate-100">调整筛选条件</h3>
                                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">修改后应用，练习入口保持在页面下方</p>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-3">
                                                <button type="button" onClick={() => {
                                                    setMobileDraftQuizConfig(previous => ({...(previous || quizConfig),count:20,customCount:20,type:[...QUIZ_QUESTION_TYPE_VALUES],filter:'all'}));
                                                    setMobileDraftThreshold(2);
                                                    setMobileDraftCustomThreshold('2');
                                                }} className="text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-300">重置</button>
                                                <button type="button" aria-label="关闭筛选面板" onClick={() => setShowMobilePracticeFilters(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"><X size={18} aria-hidden="true"/></button>
                                            </div>
                                        </div>
                                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
                                            <div>
                                                <div className={FIELD_LABEL}>题目数量</div>
                                                {renderQuestionCountPicker(mobileDraftQuizConfig||quizConfig,setMobileDraftQuizConfig,'quiz-count-custom-mobile',true)}
                                            </div>
                                            <div>
                                                <div className={FIELD_LABEL}>题目类型</div>
                                                {renderQuestionTypePicker(mobileDraftQuizConfig||quizConfig,setMobileDraftQuizConfig,true)}
                                            </div>
                                            <div>
                                                <div className={FIELD_LABEL}>练习模式</div>
                                                <Segmented wrapOnMobile label="练习模式" value={mobileDraftQuizConfig?.filter ?? quizConfig.filter} onChange={filter => setMobileDraftQuizConfig(previous => ({...(previous || quizConfig),filter}))} options={[
                                                    {value:'all',label:'随机'},{value:'new',label:'未做'},{value:'unmastered',label:'未掌握'},{value:'mastered',label:'已掌握'},{value:'wrong',label:'错题'},{value:'favorite',label:'收藏'},
                                                ]}/>
                                            </div>
                                            <details className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-950/45">
                                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                    <span>高级设置 · 自动掌握阈值</span>
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{mobileDraftThreshold} 遍</span>
                                                </summary>
                                                <div className="mt-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                                        <span className="text-xs text-slate-600 dark:text-slate-400">连续答对指定次数后自动掌握，答错重置</span>
                                                    </div>
                                                    <div role="group" aria-label="自动掌握阈值" className={cn(SEGMENT_TRACK,'mt-2 flex-wrap')}>
                                                        {[1,2,3,5].map(n => (
                                                            <button key={n} type="button" onClick={() => {setMobileDraftThreshold(n);setMobileDraftCustomThreshold(String(n));}} aria-pressed={mobileDraftThreshold===n} className={segmentedItem(mobileDraftThreshold===n,cn('flex-1',mobileDraftThreshold===n&&'!text-emerald-700 dark:!text-emerald-400'))}>{n===2?'2遍(默认)':`${n}遍`}</button>
                                                        ))}
                                                        <div className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">自定义</span>
                                                            <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2} aria-label="自定义自动掌握遍数" value={mobileDraftCustomThreshold} onChange={event => {
                                                                const digits = event.target.value.replace(/[^0-9]/g,'');
                                                                setMobileDraftCustomThreshold(digits);
                                                                const parsed = Number.parseInt(digits,10);
                                                                if (digits && parsed >= 1) setMobileDraftThreshold(clampMasterThreshold(parsed));
                                                            }} className="w-10 border-b border-slate-300 bg-transparent text-center text-base font-bold text-slate-800 outline-none focus:border-green-500 dark:border-slate-700 dark:text-slate-100"/>
                                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">遍</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </details>
                                        </div>
                                        <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-900">
                                            <button type="button" onClick={() => setShowMobilePracticeFilters(false)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">取消</button>
                                            <button type="button" onClick={applyMobilePracticeFilters} disabled={!mobileDraftQuizConfig || bankStatus!=='ready'} className="min-h-11 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">应用筛选条件</button>
                                        </div>
                                    </section>
                                </div>
                            )}
                            {/* 四个学习入口全部保留：手机端 2×2，宽屏端一行 */}
                            <div data-dashboard-modes className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                                {[
                                    {id:'smart-learning',title:'智能学习',subtitle:'考试计划 · 科学记忆',icon:Brain,style:'border border-indigo-500/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-violet-500/30',action:()=>runTransition(()=>setCurrentMode('smart-learning'),{animateNavCenter:true})},
                                    {id:'browse',title:'题库速览',subtitle:'完整题库 · 连续阅读',icon:Layers,style:'border-2 border-teal-100 bg-gradient-to-br from-white to-teal-50/70 text-teal-700 shadow-md shadow-teal-100/60 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg dark:border-teal-900/60 dark:from-slate-900 dark:to-teal-950/20 dark:text-teal-300 dark:shadow-none',action:()=>runTransition(()=>setCurrentMode('browse'))},
                                    {id:'quiz',title:'开始刷题',subtitle:'独立作答 · 检验掌握',icon:CheckCircle,style:'border border-blue-500/20 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30',action:()=>generateAndStartQuiz('quiz')},
                                    {id:'memorize',title:'背题模式',subtitle:'逐题记忆 · 答案学习',icon:BookOpen,style:'border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 text-blue-700 shadow-md shadow-blue-100/60 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-indigo-950/20 dark:text-blue-300 dark:shadow-none',action:()=>generateAndStartQuiz('memorize')},
                                ].map(({id,title,subtitle,icon:ModeIcon,style,action})=>(
                                    <button key={id} type="button" disabled={bankStatus!=='ready'} onClick={action}
                                            className={cn('qb-press flex min-w-0 min-h-[6.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center font-bold transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 lg:min-h-[7rem]',style)}>
                                        <ModeIcon size={24} aria-hidden="true"/>
                                        <span className="text-[15px] font-bold leading-tight sm:text-base">{title}</span>
                                        <span className={cn('text-[11px] font-medium leading-4 sm:text-xs',id==='smart-learning'||id==='quiz'?'text-white/85':id==='browse'?'text-teal-700/75 dark:text-teal-300/75':'text-blue-700/80 dark:text-blue-300/80')}>{subtitle}</span>
                                    </button>
                                ))}
                            </div>
                            {bankStatus === 'ready' && !activeTrialSubject && (
                                <div className="mt-4 text-center">
                                    <button type="button" onClick={forceUpdateBank} className="rounded-lg px-2 py-1 text-[13px] text-slate-600 underline decoration-dotted underline-offset-4 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400">发现题库旧?
                                        点击强制更新缓存
                                    </button>
                                </div>
                            )}
                        </section>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                                {
                                    label: '总题库',
                                    val: bankStatus === 'ready' ? (activePrivateBankSummary?.questionCount ?? Object.values(allQuestionBank).flat().length) : '-',
                                    icon: Layers,
                                    color: 'text-slate-600 dark:text-slate-300',
                                    bg: 'bg-slate-100 dark:bg-slate-800',
                                },
                                {
                                    label: '已掌握',
                                    val: currentMasteredIds.size,
                                    icon: CheckCircle,
                                    color: 'text-green-600 dark:text-green-400',
                                    bg: 'bg-green-50 dark:bg-green-950/30',
                                },
                                {
                                    label: '已背诵',
                                    val: currentMemorizedIds.size,
                                    icon: Eye,
                                    color: 'text-purple-600 dark:text-purple-400',
                                    bg: 'bg-purple-50 dark:bg-purple-950/30',
                                },
                                {
                                    label: '正确率',
                                    val: currentBrushedIds.size ? Math.round(currentMasteredIds.size / currentBrushedIds.size * 100) + '%' : '-',
                                    icon: BarChart3,
                                    color: 'text-orange-600 dark:text-orange-400',
                                    bg: 'bg-orange-50 dark:bg-orange-950/30',
                                },
                            ].map((item) => (
                                <div key={item.label} className="flex items-center gap-3 rounded-card border border-slate-200/80 bg-white px-4 py-3.5 shadow-md shadow-slate-200/55 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
                                    <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', item.bg, item.color)}><item.icon size={20} aria-hidden="true"/></span>
                                    <div className="min-w-0">
                                        <div className="text-xl font-bold leading-7 tabular-nums text-slate-950 dark:text-slate-50">{item.val}</div>
                                        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">{item.label}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    {/* 右侧栏：错题与收藏并排 + 易错题排行 + 数据报表 */}
                    <div className="flex min-h-0 flex-col gap-4 lg:col-span-4 lg:h-full">
                        <div className="grid shrink-0 grid-cols-1 gap-4 md:grid-cols-2">
                            <button type="button" onClick={startMistakeNotebook}
                                    className="qb-press group relative flex min-h-[8.75rem] flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-red-500 via-red-500 to-rose-600 p-4 text-left text-white shadow-lg shadow-red-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-300/60 sm:p-5 dark:shadow-red-950/30 dark:hover:shadow-red-950/45">
                                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110"/>
                                <span className="relative z-10 flex items-start justify-between gap-2">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><AlertTriangle size={20} aria-hidden="true"/></span>
                                    <span className="font-mono text-3xl font-bold leading-none tracking-tight">{currentWrongCount}</span>
                                </span>
                                <span className="relative z-10 block">
                                    <span className="block text-base font-bold leading-6">错题攻坚</span>
                                    <span className="block text-[13px] text-red-50/90">点击开始专项复习</span>
                                </span>
                            </button>
                            <button type="button" onClick={startFavoriteNotebook}
                                    className="qb-press group relative flex min-h-[8.75rem] flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 p-4 text-left text-white shadow-lg shadow-amber-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-amber-300/60 sm:p-5 dark:shadow-amber-950/35 dark:hover:shadow-amber-950/50">
                                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110"/>
                                <span className="relative z-10 flex items-start justify-between gap-2">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><Star size={20} aria-hidden="true"/></span>
                                    <span className="font-mono text-3xl font-bold leading-none tracking-tight">{currentFavoriteIds.size}</span>
                                </span>
                                <span className="relative z-10 block">
                                    <span className="block text-base font-bold leading-6">我的收藏</span>
                                    <span className="block text-[13px] text-amber-50/95">重点题目专项练习</span>
                                </span>
                            </button>
                            {lastSession && (
                                <button type="button" onClick={resumeLastSession} data-dashboard-resume
                                        className="md:col-span-2 qb-press group relative flex w-full items-center gap-3 overflow-hidden rounded-[1.5rem] border border-indigo-400/20 bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 px-4 py-3.5 text-left text-white shadow-lg shadow-indigo-200/70 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-300/60 dark:shadow-indigo-950/35 dark:hover:shadow-indigo-950/50">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-12 h-32 w-32 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><Bookmark size={20} aria-hidden="true"/></span>
                                    <span className="relative z-10 min-w-0 flex-1">
                                        <span className="block text-[15px] font-bold leading-6 text-white">继续上次的学习</span>
                                        <span className="block truncate text-[13px] text-indigo-100">{lastSession.mode === 'memorize' ? '背题模式' : (lastSession.mode === 'mistakes' ? '错题攻坚' : (lastSession.mode === 'favorites' ? '我的收藏' : '刷题模式'))} ·
                                            剩余 {lastSession.questions.length - lastSession.currentIndex} 题</span>
                                    </span>
                                    <ChevronRight size={20} aria-hidden="true" className="relative z-10 shrink-0 text-white/90"/>
                                </button>
                            )}

                            {currentSubject?.privateBank && !activeTrialSubject && (
                                <button type="button" onClick={() => runTransition(() => { setCurrentMode('ranking'); loadWrongQuestionRanking(selectedSubject, true); })} className="md:col-span-2 qb-press group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-orange-500 via-orange-500 to-amber-600 px-4 py-3.5 text-left text-white shadow-lg shadow-orange-200/75 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-300/60 dark:shadow-orange-950/30 dark:hover:shadow-orange-950/45">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><TrendingUp size={20} aria-hidden="true"/></span>
                                        <span className="block min-w-0">
                                            <span className="block text-[15px] font-bold leading-6">题库内部易错榜</span>
                                            <span className="block text-[13px] text-orange-50/90">查看本题库授权用户的匿名易错统计</span>
                                        </span>
                                    </span>
                                    <span className="relative z-10 shrink-0 text-xl" aria-hidden="true">📊</span>
                                </button>
                            )}
                            {!currentSubject?.isCustom && !currentSubject?.privateBank && (
                                <button type="button" onClick={() => runTransition(() => { setCurrentMode('ranking'); loadWrongQuestionRanking(); })} className="md:col-span-2 qb-press group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-orange-500 via-orange-500 to-amber-600 px-4 py-3.5 text-left text-white shadow-lg shadow-orange-200/75 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-300/60 dark:shadow-orange-950/30 dark:hover:shadow-orange-950/45">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><TrendingUp size={20} aria-hidden="true"/></span>
                                        <span className="block min-w-0">
                                            <span className="block text-[15px] font-bold leading-6">易错题排行</span>
                                            <span className="block text-[13px] text-orange-50/90">查看全站最易错的题目</span>
                                        </span>
                                    </span>
                                    <span className="relative z-10 shrink-0 text-xl" aria-hidden="true">📊</span>
                                </button>
                            )}
                        </div>
                        <Link
                            to={`/report?subject=${encodeURIComponent(selectedSubject)}`}
                            state={{ fromBank: { id: selectedSubject, name: activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name || '' } }}
                            className="qb-press group flex min-h-0 flex-col rounded-[1.5rem] border border-slate-200/80 bg-white p-5 no-underline shadow-lg shadow-slate-200/65 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/80 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/25 dark:hover:border-blue-900/70 dark:hover:shadow-black/35 lg:flex-1">
                            <div className="mb-4 flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><PieChart size={20} aria-hidden="true"/></span>
                                <div className="min-w-0">
                                    <div className="text-base font-bold leading-6 text-slate-950 dark:text-slate-50">数据报表</div>
                                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">近7天学习趋势</div>
                                </div>
                            </div>
                            <div className="mb-4 grid grid-cols-2 gap-3">
                                <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white px-3 py-2.5 text-center shadow-inner shadow-slate-100/70 dark:border-slate-800/70 dark:from-slate-950/70 dark:to-slate-900 dark:shadow-none">
                                    <div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">累计已刷</div>
                                    <div className="text-xl font-bold leading-7 tabular-nums text-slate-800 dark:text-slate-100">{currentBrushedIds.size}</div>
                                </div>
                                <div className="rounded-xl border border-green-100 bg-gradient-to-br from-green-50 to-emerald-50/70 px-3 py-2.5 text-center shadow-inner shadow-green-100/70 dark:border-green-900/25 dark:from-green-950/30 dark:to-emerald-950/20 dark:shadow-none">
                                    <div className="mb-1 text-xs font-medium text-green-700 dark:text-green-400">已掌握</div>
                                    <div className="text-xl font-bold leading-7 tabular-nums text-green-700 dark:text-green-400">{currentMasteredIds.size}</div>
                                </div>
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col border-t border-slate-100 pt-3 dark:border-slate-800">
                                <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400/90 dark:bg-emerald-300/90"/>已掌握</span>
                                        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-blue-400/90 dark:bg-blue-300/90"/>未掌握</span>
                                    </div>
                                    <span>按当前掌握状态</span>
                                </div>
                                <div className="flex h-28 items-end justify-between gap-2 lg:h-auto lg:min-h-[7rem] lg:flex-1">
                                    {weeklyStats.data.map((day, idx) => {
                                        const rawPercent = (day.count / weeklyStats.max) * 100;
                                        const heightPercent = day.count === 0 ? 8 : Math.max(15, rawPercent);
                                        const masteredPercent = day.count > 0 ? (day.masteredCount / day.count) * 100 : 0;
                                        const tooltip = `${day.count}条学习记录 · 已掌握 ${day.masteredCount} · 未掌握 ${day.unmasteredCount}`;
                                        return (
                                            <div key={idx} className="group/bar flex h-24 flex-1 flex-col items-center justify-end gap-1 lg:h-full">
                                                <div className="relative flex w-full flex-1 items-end justify-center">
                                                    {day.count > 0 && (
                                                        <div className="pointer-events-none absolute -top-7 z-10 mb-1 whitespace-nowrap rounded bg-slate-800 px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover/bar:opacity-100 dark:border dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">{tooltip}</div>
                                                    )}
                                                    <div
                                                        title={day.count > 0 ? tooltip : `${day.date}：暂无学习记录`}
                                                        aria-label={day.count > 0 ? tooltip : `${day.date}：暂无学习记录`}
                                                        style={{height: `${heightPercent}%`}}
                                                        className={cn('relative w-3.5 shrink-0 overflow-hidden rounded-t-lg transition-[height,filter] duration-500 ease-out md:w-4', day.isToday ? 'ring-1 ring-inset ring-blue-400/35 shadow-sm shadow-blue-200/30 dark:ring-blue-300/35 dark:shadow-blue-950/25' : '', day.count === 0 ? 'bg-slate-200/70 dark:bg-slate-800' : 'bg-slate-200/25 dark:bg-slate-800/35')}
                                                    >
                                                        {day.count > 0 && (
                                                            <>
                                                                {/* 蓝色作为整根学习记录柱的底色，绿色从底部覆盖已掌握部分；两者没有拼接缝。 */}
                                                                <div className="absolute inset-0 bg-gradient-to-t from-blue-400/95 to-blue-300/95 dark:from-blue-400 dark:to-blue-300"/>
                                                                {day.masteredCount > 0 && (
                                                                    <div
                                                                        className="absolute inset-x-0 bottom-0 z-10 rounded-t-lg bg-gradient-to-t from-emerald-400/95 to-emerald-300/95 dark:from-emerald-400 dark:to-emerald-300"
                                                                        style={{height: `${masteredPercent}%`}}
                                                                    />
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className={cn('text-xs tabular-nums', day.isToday ? 'font-semibold text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400')}>{day.date}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </Link>
                    </div>
            </DashboardMainContentShell>
        </DashboardPage>
        </div>
        </div>
    );
    // --- 修复版：计算最近7天刷题数据 ---
    const weeklyStats = (() => {
        const stats = [];
        const today = new Date();
        let maxCount = 5;
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            d.setHours(0, 0, 0, 0);
            const dateStr = d.toLocaleDateString('zh-CN', {month: 'numeric', day: 'numeric'});
            const dayEntries = currentHistory.filter(h => {
                const hDate = new Date(h.timestamp);
                hDate.setHours(0, 0, 0, 0);
                return hDate.getTime() === d.getTime();
            });
            const count = dayEntries.length;
            const masteredCount = dayEntries.filter(entry => currentMasteredIds.has(entry.questionId)).length;
            const unmasteredCount = count - masteredCount;
            if (count > maxCount) maxCount = count;
            stats.push({date: dateStr, count, masteredCount, unmasteredCount, isToday: i === 0});
        }
        return {data: stats, max: maxCount};
    })();
    const renderCard = () => {
        const cardBankShortName = activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name);
        const modeMeta = currentMode === 'memorize'
            ? { label: '背题模式', Icon: BookOpen, iconClass: 'text-emerald-600 dark:text-emerald-400' }
            : currentMode === 'mistakes'
                ? { label: '错题复习', Icon: AlertTriangle, iconClass: 'text-red-500 dark:text-red-400' }
                : currentMode === 'favorites'
                    ? { label: '收藏夹', Icon: Bookmark, iconClass: 'text-amber-500 dark:text-amber-400' }
                    : { label: '刷题模式', Icon: Zap, iconClass: 'text-blue-600 dark:text-blue-400' };
        const ModeIcon = modeMeta.Icon;
        const cardTitle = cardBankShortName ? `${cardBankShortName}-${modeMeta.label}` : modeMeta.label;
        const cardNav = (
            <PageNav
                layoutMode="full"
                activeTab="/square"
                onHome={switchSubject}
                navActions={appNavActions}
                back={{ label: '退出练习', onClick: exitToDashboard }}
                title={
                    <span className="flex min-w-0 items-center gap-1.5" title={cardTitle}>
                        <ModeIcon size={15} className={`app-nav-bank-icon shrink-0 ${modeMeta.iconClass}`} aria-hidden="true" />
                        <h1 className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[15px] dark:text-slate-100">{cardTitle}</h1>
                    </span>
                }
                actions={questions.length > 0 ? (
                    <span className="md:hidden px-1.5 text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300" aria-label="当前进度">
                        {currentIndex + 1}/{questions.length}
                    </span>
                ) : null}
            />
        );
        if (!questions.length) return <>{cardNav}<div
            className="h-full pt-[var(--qbank-nav-offset)] flex items-center justify-center text-slate-400">题库为空</div></>;
        const currentQ = currentQuestion;
        if (!currentQ) {
            const isPrivateLoading=Boolean(activePrivateBankProvider);
            return (
                <>
                    {cardNav}
                    <div data-wide-study="quiz" className="h-full flex flex-col md:flex-row bg-slate-100 dark:bg-slate-950">
                        <QuizSidebar
                            questions={questions}
                            currentIndex={currentIndex}
                            answerResults={answerResults}
                            currentMode={currentMode}
                            isQuiz={currentMode !== 'memorize'}
                            onExit={exitToDashboard}
                            onChangeQuestion={changeQuestion}
                            hideTopControls
                        />
                        <div className="flex-1 flex flex-col h-full min-h-0 relative">
                            <div ref={quizScrollRef} data-testid="quiz-question-scroll"
                                className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-[calc(var(--qbank-nav-offset)+1rem)] md:px-8 md:pb-8 md:pt-[calc(var(--qbank-nav-offset)+1.75rem)] lg:px-12 lg:pb-12 lg:pt-[calc(var(--qbank-nav-offset)+2rem)] flex items-start justify-center">
                                <div className="w-full max-w-5xl space-y-6 md:space-y-8">
                                    <div data-testid="private-question-loading" role={privateQuestionError?'alert':'status'}
                                        className="min-h-[55vh] flex flex-col items-center justify-center gap-4 px-4 text-sm text-slate-500">
                                        {privateQuestionError ? (
                                            <>
                                                <p>{privateQuestionError}</p>
                                                <button onClick={()=>setPrivateQuestionRetry(v=>v+1)} className="rounded-xl bg-blue-600 px-4 py-2 text-white">重试</button>
                                                <button onClick={exitToDashboard}>返回题库主页</button>
                                            </>
                                        ) : (
                                            <>
                                                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500"/>
                                                <span>{isPrivateLoading?'正在从私密题库安全读取当前题目…':'题目索引异常，请返回重试'}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            );
        }
        const isQuiz = currentMode !== 'memorize';
        const showContent = !isQuiz || showExplanation;
        return (
            <>
                {cardNav}
                <div data-wide-study="quiz" className="h-full flex flex-col md:flex-row bg-slate-100 dark:bg-slate-950">
                <QuizSidebar
                    questions={questions}
                    currentIndex={currentIndex}
                    answerResults={answerResults}
                    currentMode={currentMode}
                    isQuiz={isQuiz}
                    onExit={exitToDashboard}
                    onChangeQuestion={changeQuestion}
                    hideTopControls
                />
                <div className="flex-1 flex flex-col h-full min-h-0 relative">
                    <div ref={quizScrollRef} data-testid="quiz-question-scroll"
                        className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-[calc(var(--qbank-nav-offset)+1rem)] md:px-8 md:pb-8 md:pt-[calc(var(--qbank-nav-offset)+1.75rem)] lg:px-12 lg:pb-12 lg:pt-[calc(var(--qbank-nav-offset)+2rem)] flex items-start justify-center">
                        <div className="w-full max-w-5xl space-y-6 md:space-y-8">
                            {activeTrialSubject&&<div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40"><span className="font-semibold text-indigo-700 dark:text-indigo-300">免费试用 · 当前仅开放固定 {activeTrialSubject.trialCount} 题</span><button type="button" onClick={()=>openTrialUnlock({mode:'practice',questionId:currentQ.id})} className="shrink-0 font-bold text-indigo-700 underline dark:text-indigo-300">解锁全部</button></div>}
                            <div data-wide-study-grid className="grid md:grid-cols-3 gap-4 md:gap-6 items-start">
                                <QuizQuestionPanel
                                    currentQ={currentQ}
                                    revisionNotice={hanziRevisionSeen(currentQ.id)?HANZI_CHANGE_BY_ID[currentQ.id]:null}
                                    motionIndex={currentIndex}
                                    onSwipeQuestion={direction=>{const target=currentIndex+direction;if(target>=0&&target<questions.length)changeQuestion(target);}}
                                    isQuiz={isQuiz}
                                    isAnswered={isAnswered}
                                    selectedIndices={selectedIndices}
                                    fillInputs={fillInputs}
                                    isFavorited={effectiveFavoriteIds.has(currentQ.id)}
                                    onToggleFavorite={() => toggleFavorite(currentQ.id)}
                                    isMastered={currentQ.masteryEligible === false ? false : effectiveMasteredIds.has(currentQ.id)}
                                    onToggleMastered={currentQ.masteryEligible === false ? undefined : () => toggleMastered(currentQ.id)}
                                    correctStreak={currentQ.masteryEligible === false ? 0 : (effectiveCorrectStreaks[currentQ.id] || 0)}
                                    masterThreshold={masterThreshold}
                                    onOptionClick={handleOptionClick}
                                    onSubmit={submitAnswer}
                                    onFillInputChange={(i, v) => setFillInputs(prev => {
                                        const n = [...prev];
                                        n[i] = v;
                                        return n;
                                    })}
                                    onFillSubmit={submitFillAnswer}
                                    headerAction={<QuestionCompare disabled={isQuiz&&!isAnswered} key={currentQ.id} current={currentQ} bank={allQuestionBank} privateBankProvider={activePrivateBankProvider} chapterOptions={getSubjectChapterOptions(currentSubject)} brushedIds={effectiveBrushedIds} favoriteIds={effectiveFavoriteIds} onTrialUnlock={activeTrialSubject?openTrialUnlock:undefined} selectedIndices={isQuiz&&isAnswered?selectedIndices:[]} attemptHistory={currentHistory} />}
                                />
                                <QuizNavControls
                                    currentIndex={currentIndex}
                                    total={questions.length}
                                    isQuiz={isQuiz}
                                    onPrev={prevQuestion}
                                    onNext={nextQuestion}
                                    onMemorizeNext={handleMemorizeCheck}
                                    questionType={currentQ.type}
                                    isAnswered={isAnswered}
                                    mobileFooter={quizMobileFooter}
                                    optionCount={currentQ.options?.length||0}
                                    selectedIndices={selectedIndices}
                                    onOptionClick={handleOptionClick}
                                    onSubmit={submitAnswer}
                                />
                            </div>
                            {showContent && (
                                <div className="qbank-reveal"><div className="qbank-reveal-inner">
                                <QuizDiscussionPanel
                                    currentQ={currentQ}
                                    customNotes={customNotes}
                                    commentSectionRef={commentSectionRef}
                                    newComment={newComment}
                                    setNewComment={setNewComment}
                                    submitLocalNote={submitLocalNote}
                                    formatDate={formatDate}
                                />
                                </div></div>
                            )}
                        </div>
                    </div>
                    <div ref={setQuizMobileFooter} data-testid="quiz-mobile-footer" className="md:hidden shrink-0 z-10 empty:hidden"/>
                </div>
            </div>
            </>
        )
    };
    // --- 登录界面 (适配 Cloudflare API) ---
    const renderLoginScreen = () => (
        <LoginScreen
            brushedCount={[...effectiveBrushedIds].filter(activeHanziId).length}
            username={username}
            password={password}
            authLoading={authLoading}
            authError={authError}
            onUsernameChange={setUsername}
            onPasswordChange={setPassword}
            onClose={() => setShowLoginScreen(false)}
            onSubmit={async (e) => {
                e.preventDefault();
                setAuthLoading(true);
                setAuthError(null);
                try {
                    const res = await api.loginWithProgress(username, password);
                    if(res.privacy&&!res.privacy.accepted){privacyRedirect();setAuthLoading(false);return;}
                    lastHeartbeatAtRef.current = Date.now();
                    // 登录成功不代表随附的进度完整。缺失时沿用本地日志，由常规同步恢复。
                    loginProgressRef.current=res.privacy?.cloudSync&&hasCompleteProgress(res.initialProgress)
                        ?{uid:res.user.id,progress:res.initialProgress}:null;
                    if(activeTrialSubject){
                        const merged=mergeBoundTrialProgress(trialProgress,readPrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id),trialProgress?.fingerprints||{});
                        const saved=writePrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id,merged);
                        setTrialProgress(saved);if(JSON.stringify(readPrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id))===JSON.stringify(saved))writePrivateBankTrialProgress(activeTrialSubject.bankId,null,emptyPrivateBankTrialProgress());
                        setShowTrialUnlock(true);
                    }
                    setCurrentUser(res.user);
                    if (res.onlineCount !== undefined) {
                        setOnlineCount(res.onlineCount);
                    }
                    if (res.appVersion) {
                        applyRemoteVersion(res.appVersion);
                    }
                    setShowLoginScreen(false);
                    setAuthLoading(false);
                } catch (err) {
                    setAuthError(err.message || '登录失败');
                    setAuthLoading(false);
                }
            }}
        />
    );
    // No public interaction prefetch after retirement.
    const renderQuestionDetailModal = () => (
        <QuestionDetailModal
            viewingRankQuestion={viewingRankQuestion}
            onClose={() => setViewingRankQuestion(null)}
            isFavorited={viewingRankQuestion ? effectiveFavoriteIds.has(viewingRankQuestion.id) : false}
            onToggleFavorite={() => viewingRankQuestion && toggleFavorite(viewingRankQuestion.id)}
            isMastered={viewingRankQuestion && !nonMasteryQuestionIds.has(viewingRankQuestion.id) ? effectiveMasteredIds.has(viewingRankQuestion.id) : false}
            onToggleMastered={viewingRankQuestion && !nonMasteryQuestionIds.has(viewingRankQuestion.id) ? () => toggleMastered(viewingRankQuestion.id) : undefined}
        />
    );
    // --- 排行榜页面：沿用全局导航，返回键回课程主页 ---
    const renderRankingPage = () => {
        const isPrivateRanking=selectedSubject?.startsWith('private-');
        const isCombinedXigaiRanking=isPrivateRanking&&selectedSubject.slice(8)===SHARED_XIGAI_PRIVATE_BANK_ID;
        const rankingBankShortName = activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name;
        const rankingKind=isCombinedXigaiRanking?'综合':isPrivateRanking?'内部':'全站';
        const rankingTitle = rankingBankShortName ? `${rankingBankShortName}-${rankingKind}易错榜` : (isCombinedXigaiRanking?'习概综合易错榜':isPrivateRanking?'题库内部易错榜':'全站易错榜');
        const rankingRows=isPrivateRanking
            ? wrongQuestionRanking.filter(item=>item?.questionId?.startsWith('PRV-'+selectedSubject.slice(8)+'-Q'))
            : wrongQuestionRanking.filter(item=>item&&getQuestionSubjectId(item.questionId)===selectedSubject);
        return (
            <div className="flex h-full flex-col">
                <PageNav
                    layoutMode="full" activeTab="/square" onHome={switchSubject} navActions={appNavActions}
                    title={
                        <span className="flex min-w-0 items-center gap-1.5" title={rankingTitle}>
                            <Trophy size={15} className="app-nav-bank-icon shrink-0 text-orange-500 dark:text-orange-400" aria-hidden="true" />
                            <h1 className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[15px] dark:text-slate-100">{rankingTitle}</h1>
                        </span>
                    }
                    back={{ label: '返回', onClick: () => runTransition(() => setCurrentMode('dashboard')) }}
                    actions={
                        <IconButton label="刷新榜单" onClick={() => {
                            setWrongQuestionRanking([]);
                            loadWrongQuestionRanking(selectedSubject, true);
                        }}>
                            <RefreshCw size={18} aria-hidden="true"/>
                        </IconButton>
                    }
                />
                <RankingPage
                    wrongQuestionRanking={rankingRows}
                    onOpenQuestion={openRankingQuestion}
                    loading={rankingLoading}
                    error={rankingError}
                    emptyMessage={isCombinedXigaiRanking?'暂时没有易错数据。付费题库与智慧马院免费版的统计会在这里统一展示。':isPrivateRanking?'暂时没有内部易错数据。授权用户开启匿名统计后，答题记录会汇总到这里。':'暂时没有全站易错数据。'}
                    privateBankProvider={isPrivateRanking?activePrivateBankProvider:null}
                />
            </div>
        );
    };
    const renderSubjectSelectionModal = () => {
        if (!selectorModal.open) return null;
        const selectedSet = new Set(selectorModal.selectedValues || []);
        const toggleValue = (value) => {
            setSelectorModal(prev => {
                const current = new Set(prev.selectedValues || []);
                if (prev.allowMulti) {
                    if (current.has(value)) current.delete(value);
                    else current.add(value);
                    return {...prev, selectedValues: Array.from(current)};
                }
                return {...prev, selectedValues: [value]};
            });
        };
        const selectAll = () => {
            setSelectorModal(prev => ({...prev, selectedValues: prev.options.map(o => o.value)}));
        };
        const clearAll = () => setSelectorModal(prev => ({...prev, selectedValues: []}));
        return (
            <div style={{ viewTransitionName: 'modal' }} className="fixed inset-0 z-[120] bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
                <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-card sm:rounded-card shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[82vh] flex flex-col">
                    <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">{selectorModal.title}</h3>
                        {selectorModal.description && (
                            <p className="text-xs sm:text-sm mt-1 text-slate-500 dark:text-slate-400">{selectorModal.description}</p>
                        )}
                    </div>
                    <div className="px-4 sm:px-5 pt-3 flex items-center justify-between">
                        {selectorModal.allowMulti ? (
                            <div className="flex gap-2">
                                <button onClick={selectAll} className="px-2.5 py-1 text-xs rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">全选</button>
                                <button onClick={clearAll} className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">清空</button>
                            </div>
                        ) : <div />}
                        <div className="text-xs text-slate-400 dark:text-slate-500">已选 {selectedSet.size}</div>
                    </div>
                    <div className="p-4 sm:p-5 overflow-y-auto space-y-2">
                        {selectorModal.options.map(opt => {
                            const active = selectedSet.has(opt.value);
                            return (
                                <button
                                    key={opt.value}
                                    onClick={() => toggleValue(opt.value)}
                                    className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm font-medium transition ${active ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/30 dark:text-blue-300' : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                    <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                        <button onClick={() => closeSubjectSelectorModal(null)} className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold dark:bg-slate-800 dark:text-slate-200">取消</button>
                        <button onClick={() => closeSubjectSelectorModal(Array.from(selectedSet))} className="py-2.5 rounded-xl bg-blue-600 text-white font-semibold disabled:opacity-60" disabled={selectedSet.size === 0}>确定</button>
                    </div>
                </div>
            </div>
        );
    };
    const hasActiveQuizSession = ['quiz', 'memorize', 'mistakes', 'favorites'].includes(currentMode) && questions.length > 0;
    useStudyTimeTracker({user:currentUser,subject:selectedSubject,mode:currentMode,enabled:!!(active&&!inSquare&&hasActiveQuizSession&&currentQuestion&&!activeTrialSubject&&!studyCompletion&&!showLoginScreen&&!showUpdateModal)});
    useStudyTimeSync(currentUser);
    if(!hydrated)return !active ? null : hydrationError ? (
        <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
            <section className="max-w-md text-center space-y-4" role="alert">
                <h1 className="text-xl font-bold">本地学习记录暂时无法读取</h1>
                <p>为防止空记录覆盖原有数据，已暂停答题记录写入和云同步。请勿清除网站数据。</p>
                <button type="button" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold" onClick={()=>setHydrationAttempt(v=>v+1)}>重新读取本地记录</button>
            </section>
        </main>
    ) : (
        <LoadingProgress title="正在恢复本地学习数据" detail={hydrationProgress.detail} progress={hydrationProgress.percent}/>
    );
    const home = active && !inSquare && !(!currentUser && showLoginScreen) && (!selectedSubject && !hasActiveQuizSession ? renderSubjectSelector() : (
        <div className="h-full font-sans text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-950 transition-colors duration-300">
            {!['dashboard','ranking','smart-learning','browse','quiz','memorize','mistakes','favorites'].includes(currentMode) && <PageNav hidden layoutMode="full" />}
            {currentMode === 'dashboard' && renderDashboard()}
            {currentMode === 'smart-learning' && selectedSubject && <SmartLearning
                onInitialQuestionHandled={()=>setTrialLearningResume(null)}
                initialQuestionId={trialLearningResume?.subjectId===selectedSubject?trialLearningResume.questionId:null}
                key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject}
                subject={activeTrialSubject?activeTrialSubject.learningSubject:selectedSubject}
                subjectName={activeTrialSubject?activeTrialSubject.name+' · 免费试用':(currentSubject?.name||selectedSubject)}
                subjectShortName={activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name)}
                bank={allQuestionBank}
                privateBankSummary={activePrivateBankSummary}
                privateBankProvider={activePrivateBankProvider}
                user={activeTrialSubject?trialUser:currentUser}
                wrongIds={effectiveWrongIds}
                masteredIds={effectiveMasteredIds}
                brushedIds={effectiveBrushedIds}
                favoriteIds={effectiveFavoriteIds}
                onToggleFavorite={toggleFavorite}
                chapterOptions={getSubjectChapterOptions(currentSubject)}
                onAttempt={handleLearningAttempt}
                attemptHistory={currentHistory}
                trialMode={!!activeTrialSubject}
                onTrialUnlock={activeTrialSubject?openTrialUnlock:undefined}
                onTrialQuestion={id=>{trialCurrentQuestionIdRef.current=id;}}
                onHome={switchSubject}
                navActions={appNavActions}
                onBack={() => runTransition(() => setCurrentMode('dashboard'))}
            />}
            {currentMode === 'browse' && selectedSubject && (activePrivateBankProvider
                ? <PrivateQuestionBankBrowse key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject} provider={activePrivateBankProvider} subject={selectedSubject} subjectName={currentSubject?.name || selectedSubject} subjectShortName={activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name} user={currentUser} chapterOptions={getSubjectChapterOptions(currentSubject)} favoriteIds={effectiveFavoriteIds} wrongIds={effectiveWrongIds} masteredIds={effectiveMasteredIds} attemptHistory={currentHistory} onToggleFavorite={toggleFavorite} onHome={switchSubject} navActions={appNavActions} onBack={() => runTransition(() => setCurrentMode('dashboard'))} />
                : <QuestionBankBrowse
                    key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject}
                    bank={allQuestionBank}
                    subject={selectedSubject}
                    subjectName={currentSubject?.name || selectedSubject}
                    subjectShortName={activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name)}
                    user={activeTrialSubject?trialUser:currentUser}
                    favoriteIds={effectiveFavoriteIds}
                    wrongIds={effectiveWrongIds}
                    masteredIds={effectiveMasteredIds}
                    attemptHistory={currentHistory}
                    onToggleFavorite={toggleFavorite}
                    onHome={switchSubject}
                    navActions={appNavActions}
                    topBanner={activeTrialSubject&&<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40"><span className="font-semibold text-indigo-700 dark:text-indigo-300">免费试用 · 速览范围为固定 {activeTrialSubject.trialCount} 题</span><button type="button" onClick={()=>openTrialUnlock({mode:'browse'})} className="font-bold text-indigo-700 underline dark:text-indigo-300">解锁完整题库</button></div>}
                    onBack={() => runTransition(() => setCurrentMode('dashboard'))}
                />)}
            {['quiz', 'memorize', 'mistakes', 'favorites'].includes(currentMode) && renderCard()}
            {currentMode === 'ranking' && renderRankingPage()}
            {viewingRankQuestion && renderQuestionDetailModal()}
            {renderSubjectSelectionModal()}
            {activeTrialSubject&&showTrialUnlock&&<PrivateBankTrial
                key={'unlock-'+activeTrialSubject.bankId}
                bank={{...activeTrialSubject,id:'private-'+activeTrialSubject.bankId,privateBank:true,questionCount:activeTrialSubject.fullQuestionCount,trialEnabled:true,trialCount:activeTrialSubject.trialCount}}
                currentUser={currentUser}
                onRequireLogin={()=>setShowLoginScreen(true)}
                onClose={()=>setShowTrialUnlock(false)}
                onUnlock={resumeTrialAfterUnlock}
                unlockOnly
                initialRows={Object.values(activeTrialSubject.questionBank||{}).flat()}
                initialProgress={trialProgress}
                initialContext={trialUnlockContext}
            />}
            <AutoMasterNoticeToast
                notice={autoMasterNotice}
                onDismiss={() => setAutoMasterNotice(null)}
            />
            <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
                <FeatureGuide
                    variant="toast"
                    visible={wrongGuide.visible}
                    title="错题会自动收录"
                    description="答错的题目会进入「错题攻坚」，回到课程主页即可集中复习。"
                    actionLabel="知道了"
                    onAction={wrongGuide.dismiss}
                    onDismiss={wrongGuide.dismiss}
                    testId="guide-wrong"
                />
                <FeatureGuide
                    variant="toast"
                    visible={favoriteGuide.visible}
                    title="收藏的题目可以集中复习"
                    description="收藏会在课程主页的「我的收藏」中统一展示，适合整理考前重点。"
                    actionLabel="知道了"
                    onAction={favoriteGuide.dismiss}
                    onDismiss={favoriteGuide.dismiss}
                    testId="guide-favorite"
                />
            </div>
            {/* API 受限提示 */}
            {apiLimitReached && (
                <div className="fixed bottom-0 left-0 right-0 z-[100] animate-enter">
                    <div className="bg-red-600 text-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
                        <div className="max-w-4xl mx-auto flex items-start md:items-center gap-4">
                            <div className="p-2 bg-white/20 rounded-full shrink-0 animate-pulse"><Zap size={24}
                                                                                                      className="text-white"/>
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-lg flex items-center gap-2">服务受限</h3>
                                <p className="text-red-100 text-sm mt-1 leading-snug">
                                    API 请求过于频繁，云端同步等功能暂时不可用，本地刷题不受影响。
                                </p>
                            </div>
                            <button onClick={() => setApiLimitReached(false)}
                                    className="p-2 hover:bg-white/20 rounded-lg shrink-0"><X size={20}/></button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    ));
    return (
        <>
        {active && !currentUser && showLoginScreen ? renderLoginScreen() : home}
        {visitedSquare && renderBankSquare(inSquare && !(!currentUser && showLoginScreen))}
        <input ref={importInputRef} type="file" accept=".json,application/json" hidden onChange={handleImportProgress} />
        {active&&studyCompletion&&<StudyCompletion summary={studyCompletion} onClose={()=>setStudyCompletion(null)}/>}
        <UpdateNoticeModal
            open={showUpdateModal}
            currentVersion={CURRENT_APP_VERSION}
            remoteVersionInfo={remoteVersionInfo}
            onReload={handleAppRefresh}
            onClose={() => {
                dismissedUpdateVersionRef.current = remoteVersionInfo.version;
                setUpdatePending(false);
            }}
        />
        <PrivateBankInvitePrompt
            currentUser={currentUser}
            loginOpen={!currentUser&&showLoginScreen}
            isHomePage={active && pathname === '/' && currentMode === 'dashboard' && !showLoginScreen}
            onRequireLogin={()=>{
                if(!active)navigate('/?login=1');
                else setShowLoginScreen(true);
            }}
            onUnlockPrivateBank={addPrivateSubject}
        />
        </>
    );
}
export default App;
);
            const seenPublic=new Set(),seenPrivate=new Set();
            const pairs=record.pairs.filter(pair=>{
                const publicId=String(pair?.publicId||''),privateId=String(pair?.privateId||'');
                if(!/^HGD-XIGAI-Q[1-9]\\d*$/.test(publicId)||!privatePattern.test(privateId)||seenPublic.has(publicId)||seenPrivate.has(privateId))return false;
                seenPublic.add(publicId);seenPrivate.add(privateId);
                return true;
            }).map(pair=>({publicId:String(pair.publicId),privateId:String(pair.privateId),masteryEligible:pair.masteryEligible!==false}));
            setSharedXigaiProgressMap({uid:String(currentUser.id),bankId:SHARED_XIGAI_PRIVATE_BANK_ID,version:Number(record.version),sourceRevision:Number(record.sourceRevision),pairs});
        }).catch(error=>console.warn('习概同题进度映射缓存读取失败',error));
        return ()=>{cancelled=true;};
    },[currentUser?.id,privateSubjectsLoaded,privateSubjects]);
    useEffect(()=>{
        if(privateSubjectsLoaded&&selectedSubject?.startsWith('private-')&&!privateSubjects.some(subject=>subject.id===selectedSubject)){
            setSelectedSubject(null);
            setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);trialCurrentQuestionIdRef.current=null;
            setAllQuestionBank({});
            setBankStatus('idle');
        }
    },[selectedSubject,privateSubjects,privateSubjectsLoaded]);
    // 私有题库旧版本曾写入 IndexedDB；升级后清理所有历史明文缓存。
    useEffect(()=>{
        localforage.keys().then(async keys=>{
            const removeKeys=keys.filter(key=>
                String(key).startsWith('hf_private_bank_v1_') ||
                String(key).startsWith(LAST_SESSION_KEY_PREFIX+'private-') || String(key).startsWith(LAST_SESSION_KEY_PREFIX+'trial-')
            );
            await Promise.all(removeKeys.map(key=>localforage.removeItem(key)));
            const statsKeys=keys.filter(key=>String(key).startsWith('app_attempt_outbox_v1:'));
            await Promise.all(statsKeys.map(async key=>{
                const rows=await localforage.getItem(key)||[];
                const safe=Array.isArray(rows)?rows.filter(item=>!String(item?.questionId||'').startsWith('PRV-')):[];
                if(safe.length!==rows.length)await localforage.setItem(key,safe);
            }));
        }).catch(error=>{
            console.warn('清理旧版私有题库缓存、答题会话或统计记录失败',error);
        });
        try{
            Object.keys(localStorage).filter(key=>
                key.startsWith('hf_private_bank_v1_') ||
                key.startsWith(LAST_SESSION_KEY_PREFIX+'private-')
            ).forEach(key=>localStorage.removeItem(key));
        }catch{}
    },[]);
    // 切换题库或账号时销毁上一份私有题库 Worker，避免旧数据跨会话残留。
    useEffect(()=>{
        setAllQuestionBank({});setPrivateBankSummary(null);setPrivateBankProvider(null);setPrivateBankAccessMode(null);
        setSearchKeyword('');setSearchResults([]);setShowSearchResults(false);setViewingRankQuestion(null);
        if(['quiz','memorize','mistakes','favorites'].includes(currentMode)){setCurrentMode('dashboard');setQuestions([]);setCurrentIndex(0);setSelectedIndices([]);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);}
        const previous=privateBankWorkerRef.current;privateBankWorkerRef.current=null;previous?.dispose();
        return ()=>{const worker=privateBankWorkerRef.current;if(worker){worker.dispose();privateBankWorkerRef.current=null;}};
    },[selectedSubject,currentUser?.id]);
    const nonMasteryQuestionIds = useMemo(() => new Set([
        ...NON_MASTERY_QUESTION_IDS,
        ...(activePrivateBankSummary?.nonMasteryIds||[]),
        ...Object.values(allQuestionBank || {}).flat().filter(q => q?.masteryEligible === false).map(q => q.id)
    ]), [allQuestionBank,activePrivateBankSummary]);
    useEffect(() => {
        if (!nonMasteryQuestionIds.size) return;
        if(activeTrialSubject){
            updateTrialProgress(prev=>{
                const mastered=(prev.mastered||[]).filter(id=>!nonMasteryQuestionIds.has(id));
                let correctStreaks=prev.correctStreaks||{},changed=mastered.length!==(prev.mastered||[]).length;
                for(const id of nonMasteryQuestionIds){
                    if(Object.prototype.hasOwnProperty.call(correctStreaks,id)){
                        if(correctStreaks===prev.correctStreaks)correctStreaks={...correctStreaks};
                        delete correctStreaks[id];changed=true;
                    }
                }
                return changed?{...prev,mastered,correctStreaks}:prev;
            });
            return;
        }
        setMasteredIds(prev => {
            const next = new Set(Array.from(prev).filter(id => !nonMasteryQuestionIds.has(id)));
            return next.size === prev.size ? prev : next;
        });
        setCorrectStreaks(prev => {
            let next = prev;
            for (const id of nonMasteryQuestionIds) {
                if (Object.prototype.hasOwnProperty.call(next, id)) {
                    if (next === prev) next = {...prev};
                    delete next[id];
                }
            }
            return next;
        });
    }, [nonMasteryQuestionIds,activeTrialSubject]);
    // 学习数据
    // 动态计算当前选中学科下的错题数量，实现错题卡片学科隔离
    const currentWrongCount = useMemo(() => {
        if(activePrivateBankSummary)return activePrivateBankSummary.questionIds.filter(id=>effectiveWrongIds.has(id)).length;
        if (!allQuestionBank) return 0;
        const currentQs = Object.values(allQuestionBank).flat();
        return currentQs.filter(q => effectiveWrongIds.has(q.id)).length;
    }, [allQuestionBank,activePrivateBankSummary,effectiveWrongIds]);
    const [lastSessions, setLastSessions] = useState({});
    const loadedSessionSubjectsRef = useRef(new Set());
    const mutatedSessionSubjectsRef = useRef(new Set());
    const cancelSessionSaveRef = useRef(null);
    const [privatePracticeRevision,setPrivatePracticeRevision]=useState(0);
    const privateLastSession=useMemo(()=>activePrivateBankSummary&&currentSubject?.privateBank&&bankStatus==='ready'
        ?restorePrivatePractice(readPrivatePractice(currentUser?.id,selectedSubject,currentSubject.version),activePrivateBankSummary):null,
        [activePrivateBankSummary,currentUser?.id,selectedSubject,currentSubject?.version,bankStatus,privatePracticeRevision]);
    const trialLastSession=useMemo(()=>{
        if(!activeTrialSubject||bankStatus!=='ready')return null;
        const subjectId='private-'+activeTrialSubject.bankId;
        const rows=Object.values(allQuestionBank).flat();
        const saved=readPrivatePractice('trial:'+String(currentUser?.id??'guest')+':'+activeTrialSubject.snapshotKey,subjectId,1);
        const restored=restorePrivatePractice(saved,{questions:rows});
        return restored?{...restored,subjectId:activeTrialSubject.id}:null;
    },[activeTrialSubject,bankStatus,allQuestionBank,currentUser?.id,privatePracticeRevision]);
    const lastSession = activeTrialSubject?trialLastSession:currentSubject?.privateBank?privateLastSession:(selectedSubject ? (lastSessions[selectedSubject] || null) : null);

    const setSubjectLastSession = (subjectId, session) => {
        if (!subjectId) return;
        if(String(subjectId).startsWith('trial-')){
            if(activeTrialSubject?.id!==subjectId)return;
            const privateId='private-'+activeTrialSubject.bankId;
            const uid='trial:'+String(currentUser?.id??'guest')+':'+activeTrialSubject.snapshotKey;
            if(session)writePrivatePractice(uid,privateId,1,{...session,subjectId:privateId});
            else clearPrivatePractice(uid,privateId);
            setPrivatePracticeRevision(v=>v+1);
            return;
        }
        if (String(subjectId).startsWith('private-')) {
            const version=privateSubjects.find(s=>s.id===subjectId)?.version;
            if(session&&activePrivateBankSummary&&selectedSubject===subjectId)writePrivatePractice(currentUser?.id,subjectId,version,session);
            else if(!session)clearPrivatePractice(currentUser?.id,subjectId);
            setPrivatePracticeRevision(v=>v+1);
            return;
        }
        cancelSessionSaveRef.current?.();
        const normalized = session ? normalizeLastSession(session, subjectId) : null;
        loadedSessionSubjectsRef.current.add(subjectId);
        mutatedSessionSubjectsRef.current.add(subjectId);
        setLastSessions(prev => {
            const next = { ...prev };
            if (normalized) next[subjectId] = normalized;
            else delete next[subjectId];
            return next;
        });
        if (normalized) {
            saveSubjectLastSession(subjectId, normalized).catch(console.error);
        } else {
            removeSubjectLastSession(subjectId).catch(console.error);
        }
    };
    const [hydrated, setHydrated] = useState(false);
    const [hydrationError, setHydrationError] = useState(false);
    const [hydrationAttempt, setHydrationAttempt] = useState(0);
    const [hydrationProgress, setHydrationProgress] = useState({percent:0,detail:'正在连接本地数据库…'});

    // 新增：根据当前选中学科加载的题库，实现对已掌握、已背诵、已刷过题目以及历史记录的 100% 精准学科隔离
    const currentSubjectQids = useMemo(() => {
        if(activePrivateBankSummary)return new Set(activePrivateBankSummary.questionIds);
        if (!allQuestionBank) return new Set();
        const ids = Object.values(allQuestionBank).flat().map(q => q.id);
        return new Set(ids);
    }, [allQuestionBank,activePrivateBankSummary]);

    const currentMasteredIds = useMemo(() => {
        const filtered = Array.from(effectiveMasteredIds).filter(id => currentSubjectQids.has(id) && !nonMasteryQuestionIds.has(id));
        return new Set(filtered);
    }, [effectiveMasteredIds, currentSubjectQids, nonMasteryQuestionIds]);

    const currentMemorizedIds = useMemo(() => {
        const filtered = Array.from(effectiveMemorizedIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveMemorizedIds, currentSubjectQids]);

    const currentBrushedIds = useMemo(() => {
        const filtered = Array.from(effectiveBrushedIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveBrushedIds, currentSubjectQids]);

    const currentFavoriteIds = useMemo(() => {
        const filtered = Array.from(effectiveFavoriteIds).filter(id => currentSubjectQids.has(id));
        return new Set(filtered);
    }, [effectiveFavoriteIds, currentSubjectQids]);

    const toggleFavorite = (questionId) => {
        if (!questionId) return;
        if (!effectiveFavoriteIds.has(questionId)) favoriteGuide.showOnce();
        if(activeTrialSubject){
            if(!currentSubjectQids.has(questionId))return;
            updateTrialProgress(prev=>{
                const favorites=new Set(prev.favorites||[]);
                if(favorites.has(questionId))favorites.delete(questionId);else favorites.add(questionId);
                return {...prev,favorites:[...favorites]};
            });
            return;
        }
        setFavoriteIds(prev => {
            const next = new Set(prev);
            if (next.has(questionId)) next.delete(questionId);
            else next.add(questionId);
            return next;
        });
    };

    const toggleMastered = (questionId) => {
        if (!questionId || nonMasteryQuestionIds.has(questionId)) return;
        const currentlyMastered = effectiveMasteredIds.has(questionId);
        if(activeTrialSubject){
            updateTrialProgress(prev=>{
                const mastered=new Set(prev.mastered||[]),wrong=new Set(prev.wrong||[]),streaks={...(prev.correctStreaks||{})};
                if(currentlyMastered){mastered.delete(questionId);delete streaks[questionId];}
                else{mastered.add(questionId);wrong.delete(questionId);}
                return {...prev,mastered:[...mastered],wrong:[...wrong],correctStreaks:streaks};
            });
            return;
        }
        setMasteredIds(prev => {
            const next = new Set(prev);
            if (currentlyMastered) next.delete(questionId);
            else next.add(questionId);
            return next;
        });
        if (currentlyMastered) {
            setCorrectStreaks(prev => {
                if (!prev[questionId]) return prev;
                const next = {...prev};
                delete next[questionId];
                return next;
            });
        } else {
            setWrongIds(prev => {
                if (!prev.has(questionId)) return prev;
                const next = new Set(prev);
                next.delete(questionId);
                return next;
            });
        }
    };

    const handleMasterThresholdChange = (rawVal) => {
        const nextThreshold = saveMasterThreshold(rawVal);
        setMasterThreshold(nextThreshold);
        setCustomThresholdInput(String(nextThreshold));
    };

    const hanziAccountKey=String(currentUser?.id??'guest');
    const [hanziLearningSnapshot,setHanziLearningSnapshot]=useState(null);
    useEffect(()=>{
        if(selectedSubject!=='cql-hanzi')return;
        let active=true,request=0;
        const refresh=async()=>{
            const n=++request;
            try{
                const data=await loadLearning(currentUser,'cql-hanzi');
                if(active&&n===request)setHanziLearningSnapshot({account:hanziAccountKey,events:data.events||[]});
            }catch{if(active&&n===request)setHanziLearningSnapshot({account:hanziAccountKey,events:[]});}
        };
        const unsubscribe=subscribeLearning(currentUser,'cql-hanzi',refresh);
        refresh();
        return ()=>{active=false;unsubscribe();};
    },[selectedSubject,hanziAccountKey]);
    const hanziRevisionSeen = id=>hanziSeen(id,brushedIds,history,memorizedIds,masteredIds,hanziLearningSnapshot?.account===hanziAccountKey?hanziLearningSnapshot.events:[]);
    const hanziNoticeChanges=selectedSubject==='cql-hanzi'?HANZI_CHANGES.filter(c=>c.primary||hanziRevisionSeen(c.questionId)):[];
    const currentHistory = useMemo(() => {
        const source=activeTrialSubject?(trialProgress?.history||[]):history;
        return source.filter(h => h && h.questionId && currentSubjectQids.has(h.questionId));
    }, [history, currentSubjectQids, activeTrialSubject, trialProgress]);
    const filterProgressBySubject = (items = [], subjectId = 'all') => {
        if (subjectId === 'all') return items;
        return items.filter(item => getQuestionSubjectId(item) === subjectId);
    };
    const filterHistoryBySubject = (items = [], subjectId = 'all') => {
        if (subjectId === 'all') return items;
        return items.filter(h => h && h.questionId && getQuestionSubjectId(h.questionId) === subjectId);
    };
    const sanitizeCloudIds = (ids = []) => itemsWithoutCustom(filterProgressBySubject(ids, 'all'));
    const sanitizeCloudHistory = (items = []) => filterHistoryBySubject(items, 'all').filter(h => h && h.questionId && !String(h.questionId).startsWith('custom_'));
    const itemsWithoutCustom = (items = []) => items.filter(id => id && !String(id).startsWith('custom_'));
    const getProgressSnapshot = (subjectId = 'all') => {
        const brushed = filterProgressBySubject(Array.from(brushedIds), subjectId);
        const memorized = filterProgressBySubject(Array.from(memorizedIds), subjectId);
        const mastered = filterProgressBySubject(Array.from(masteredIds).filter(id => !nonMasteryQuestionIds.has(id)), subjectId);
        const wrong = filterProgressBySubject(Array.from(wrongIds), subjectId);
        const favorite = filterProgressBySubject(Array.from(favoriteIds), subjectId);
        const hist = filterHistoryBySubject(history, subjectId);
        return { brushed, memorized, mastered, wrong, favorite, history: hist };
    };
    const dedupeAndSortHistory = (items = []) => {
        const byKey = new Map();
        for (const historyEntry of migrateHanziHistory(items || [])) {
            if (!historyEntry) continue;
            const key = historyEntry.id || `${historyEntry.timestamp}-${historyEntry.questionId}`;
            const previous = byKey.get(key);
            if (!previous) {
                byKey.set(key, historyEntry);
                continue;
            }
            const previousRevision = Number(previous.answerRevisionVersion) || 0;
            const nextRevision = Number(historyEntry.answerRevisionVersion) || 0;
            let selected = !previous.hanziLegacyQuestionId && historyEntry.hanziLegacyQuestionId
                ? historyEntry
                : previous;
            const revision = Math.max(previousRevision, nextRevision);
            if (revision > 0 && Number(selected.answerRevisionVersion) !== revision) {
                selected = { ...selected, answerRevisionVersion: revision };
            }
            const countMastered = previous.countMastered === false || historyEntry.countMastered === false
                ? false
                : previous.countMastered === true || historyEntry.countMastered === true
                    ? true
                    : undefined;
            if (typeof countMastered === 'boolean' && selected.countMastered !== countMastered) {
                selected = { ...selected, countMastered };
            }
            byKey.set(key, selected);
        }
        return [...byKey.values()].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    };
    const toStorableCustomSubject = (s) => ({
        id: s?.id,
        name: s?.name || s?.shortName || s?.id || '自定义题库',
        shortName: s?.shortName || s?.name || s?.id || '自定义',
        icon: s?.icon || '📚',
        category: s?.category || '自建题库',
        isCustom: true,
        lectures: Array.isArray(s?.lectures)
            ? s.lectures.map((l, i) => ({ id: l?.id ?? (i + 1), name: l?.name || `章节${l?.id ?? (i + 1)}` }))
            : []
    });
    const normalizeCustomSubjects = (list = []) => {
        if (!Array.isArray(list)) return [];
        return list.filter(s => s && s.id && s.isCustom).map(toStorableCustomSubject);
    };

    // 交互状态
    const [quizConfig, setQuizConfig] = useState({lectureId: 0, count: 20, customCount: 20, type: [...QUIZ_QUESTION_TYPE_VALUES], filter: 'all'});
    const [showMobilePracticeFilters, setShowMobilePracticeFilters] = useState(false);
    const [mobileDraftQuizConfig, setMobileDraftQuizConfig] = useState(null);
    const [mobileDraftThreshold, setMobileDraftThreshold] = useState(2);
    const [mobileDraftCustomThreshold, setMobileDraftCustomThreshold] = useState('2');
    const [questions, setQuestions] = useState([]);
    const [syncStatus, setSyncStatus] = useState(null);
    const [syncMsg, setSyncMsg] = useState("");
    const [showResetModal, setShowResetModal] = useState(false);
    const [studyCompletion,setStudyCompletion]=useState(null);
    const [currentMode, setCurrentMode] = useState('dashboard');
    const [currentIndex, setCurrentIndex] = useState(0);
    const [privateActiveQuestion,setPrivateActiveQuestion]=useState(null);
    const [privateQuestionError,setPrivateQuestionError]=useState('');
    const [privateQuestionRetry,setPrivateQuestionRetry]=useState(0);
    const isQuestionMode=['quiz','memorize','mistakes','favorites'].includes(currentMode);
    const privateActiveQuestionId=questions[currentIndex]?.id;
    useEffect(()=>{
        if(!activePrivateBankProvider||!isQuestionMode||!privateActiveQuestionId){setPrivateActiveQuestion(null);return;}
        let active=true;setPrivateActiveQuestion(null);setPrivateQuestionError('');
        activePrivateBankProvider.getQuestion(privateActiveQuestionId).then(question=>{if(!question)throw new Error('题目不存在，请重新打开题库');if(active)setPrivateActiveQuestion(question);}).catch(error=>{if(active){setPrivateActiveQuestion(null);setPrivateQuestionError(error.message||'题目读取失败');}});
        return ()=>{active=false;};
    },[activePrivateBankProvider,isQuestionMode,privateActiveQuestionId,privateQuestionRetry]);
    const currentQuestion=isQuestionMode?(selectedSubject?.startsWith('private-')?(privateActiveQuestion?.id===privateActiveQuestionId?privateActiveQuestion:null):(questions[currentIndex]||null)):null;
    const [showExplanation, setShowExplanation] = useState(false);
    const [selectedIndices, setSelectedIndices] = useState([]);
    const [selectedByQuestion, setSelectedByQuestion] = useState({});
    const [fillInputs, setFillInputs] = useState([]);
    const [fillInputsByQuestion, setFillInputsByQuestion] = useState({});
    const [isAnswered, setIsAnswered] = useState(false);
    const [answerResults, setAnswerResults] = useState({});
    // 首页统计：缓存先展示，每五分钟只读刷新；资源保护触发后由 API 守卫自动降频并在恢复后重试。
    const [onlineCount, setOnlineCount] = useState(null);
    const [siteMetrics,setSiteMetrics]=useState(readSiteMetricsCache);
    useEffect(()=>{
        // Do not count local development/preview traffic. Guests and signed-in users count alike.
        const production=['https://qbank.junpgle.me','https://cxcy.junpgle.me'].includes(window.location.origin);
        const local=['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
        if(!production&&!local)return;
        let active=true;
        let inFlight=false;
        let lastAttemptAt=0;
        const refreshInterval=5*60_000;
        const load=({force=false,immediate=false}={})=>{
            if(!active||inFlight||document.visibilityState==='hidden'||navigator.onLine===false)return;
            if(api.isCloudSyncPaused?.()){
                setSiteMetrics(previous=>previous?{...previous,cached:true}:previous);
                return;
            }
            const now=Date.now();
            const minimumInterval=immediate?0:force?5*60_000:refreshInterval;
            if(now-lastAttemptAt<minimumInterval)return;
            lastAttemptAt=now;
            inFlight=true;
            loadSiteMetrics(api,{readOnly:!production,force}).then(data=>{
                if(active){setSiteMetrics(data);if(data.onlineCount!==null)setOnlineCount(data.onlineCount);}
            }).catch(err=>{
                if(active){
                    setSiteMetrics(previous=>previous?{...previous,cached:true}:previous);
                    console.warn('站点统计获取失败',err.message);
                }
            }).finally(()=>{inFlight=false;});
        };
        const handleOnline=()=>load({immediate:true,force:true});
        const handleFocus=()=>load({force:true});
        const handleVisibility=()=>{if(document.visibilityState==='visible')load({force:true});};
        if(navigator.onLine!==false)load();
        const timer=window.setInterval(()=>load(),refreshInterval);
        window.addEventListener('online',handleOnline);
        window.addEventListener('focus',handleFocus);
        document.addEventListener('visibilitychange',handleVisibility);
        return ()=>{
            active=false;
            window.clearInterval(timer);
            window.removeEventListener('online',handleOnline);
            window.removeEventListener('focus',handleFocus);
            document.removeEventListener('visibilitychange',handleVisibility);
        };
    },[]);
    // 新功能状态
    const [wrongQuestionRanking, setWrongQuestionRanking] = useState([]);
    const [rankingLoading,setRankingLoading]=useState(false);
    const [rankingError,setRankingError]=useState('');
    const [viewingRankQuestion, setViewingRankQuestion] = useState(null);
    // 统一管理评论和解析的状态：{ [questionId]: { comments: [], explanations: [] } }
    const [questionThread, setQuestionThread] = useState({});
    const [showExplanationForm, setShowExplanationForm] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [newExplanation, setNewExplanation] = useState('');
    const [customNotes, setCustomNotes] = useState({});
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingCommentContent, setEditingCommentContent] = useState('');
    const [editingExplanationId, setEditingExplanationId] = useState(null);
    const [editingExplanationContent, setEditingExplanationContent] = useState('');
    const commentSectionRef = useRef(null);
    const searchSectionRef = useRef(null);
    const runTransition = (callback, {animateNavCenter = true} = {}) => {
        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const root=document.documentElement;
            if(animateNavCenter)root.classList.add('qbank-nav-center-transition');
            const transition=document.startViewTransition(() => {
                flushSync(callback);
            });
            // 跳过快照动画不代表业务更新失败；避免未处理的动画 Promise 拒绝。
            transition.ready.catch(()=>{});
            transition.finished.catch(error=>console.error('页面转场未完成',error));
            if(animateNavCenter){
                const clearNavTransition=()=>root.classList.remove('qbank-nav-center-transition');
                transition.finished.then(clearNavTransition,clearNavTransition);
            }
        } else {
            callback();
        }
    };
    // 版本状态
    const [updatePending, setUpdatePending] = useState(false);
    const showUpdateModal = updatePending && active && !inSquare && currentMode === 'dashboard'
        && !studyCompletion && !showLoginScreen;
    const dismissedUpdateVersionRef = useRef('');
    const versionRequestRef = useRef(false);
    const lastVersionAttemptRef = useRef(0);
    const [remoteVersionInfo, setRemoteVersionInfo] = useState({version: '', log: ''});
    // API 额度受限状态
    const [apiLimitReached, setApiLimitReached] = useState(false);
    const [selectorModal, setSelectorModal] = useState({
        open: false,
        title: '',
        description: '',
        allowMulti: false,
        options: [],
        selectedValues: []
    });
    const selectorResolveRef = useRef(null);
    // 批量发送题目状态策略（随 sync-all 合并发送，攒够 40 题或切后台/定时同步时统一提交）
    const statsBuffer = useRef([]);
    const statsOwnerRef=useRef(null);
    const statsWriteRef=useRef(Promise.resolve());
    const statsKey=uid=>'app_attempt_outbox_v1:'+uid;
    const isPrivateQuestionId=questionId=>typeof questionId==='string'&&questionId.startsWith('PRV-');
    const writeStats=(uid,add=[],ack=[])=>{
        const run=async()=>{
            const old=await localforage.getItem(statsKey(uid))||[];
            const removed=new Set(ack);
            const merged=[...new Map([...old,...add].filter(x=>x?.attemptId&&!removed.has(x.attemptId)&&!isPrivateQuestionId(x.questionId)).map(x=>[x.attemptId,x])).values()];
            await localforage.setItem(statsKey(uid),merged);
            return merged;
        };
        const p=statsWriteRef.current.catch(()=>{}).then(()=>navigator.locks?navigator.locks.request('qbank-attempt-outbox:'+uid,run):run());
        statsWriteRef.current=p;
        return p;
    };
    // 私有题库统计单独排队：仅保存题库/题目编号、正确性和随机尝试 ID，不保存题干、选项或作答内容。
    const privateStatsBuffer=useRef([]);
    const privateStatsWriteRef=useRef(Promise.resolve());
    const privateStatsKey=uid=>'app_private_attempt_outbox_v1:'+uid;
    const writePrivateStats=(uid,add=[],ack=[])=>{
        const run=async()=>{
            const old=await localforage.getItem(privateStatsKey(uid))||[];
            const removed=new Set(ack);
            const normalize=item=>{
                if(!item||typeof item.bankId!=='string'||!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(item.bankId)||
                    typeof item.attemptId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.attemptId)||
                    typeof item.questionId!=='string'||!item.questionId.startsWith('PRV-'+item.bankId+'-Q')||
                    !/^[1-9][0-9]*$/.test(item.questionId.slice(('PRV-'+item.bankId+'-Q').length))||
                    !Number.isSafeInteger(Number(item.version))||Number(item.version)<1||
                    typeof item.isCorrect!=='boolean'||typeof item.statsEpoch!=='string')return null;
                return {bankId:item.bankId,version:Number(item.version),attemptId:item.attemptId,questionId:item.questionId,isCorrect:item.isCorrect,statsEpoch:item.statsEpoch};
            };
            const merged=[...new Map([...old,...add].map(normalize).filter(x=>x&&!removed.has(x.attemptId)).map(x=>[x.attemptId,x])).values()];
            await localforage.setItem(privateStatsKey(uid),merged);
            return merged;
        };
        const p=privateStatsWriteRef.current.catch(()=>{}).then(()=>navigator.locks?navigator.locks.request('qbank-private-attempt-outbox:'+uid,run):run());
        privateStatsWriteRef.current=p;
        return p;
    };
    const BATCH_THRESHOLD = 40;
    const VERSION_CHECK_INTERVAL = 6 * 60 * 60 * 1000;
    const INITIAL_SYNC_COOLDOWN = 2 * 60 * 1000;
    const HEARTBEAT_IDLE_LIMIT = 15 * 60 * 1000;
    const lastActiveAtRef = useRef(Date.now());
    const lastHeartbeatAtRef = useRef(0);
    const inflightThreadIdsRef = useRef(new Set());
    // 统一处理 API 限制错误 (适配 Cloudflare 429 错误)
    const checkApiLimitError = (error) => {
        if (!error) return;
        // 如果后端返回 429 或者错误信息包含 limit
        if (error.status === 429 || (error.message && error.message.toLowerCase().includes('limit'))) {
            setApiLimitReached(true);
            console.error("API Daily Limit Exceeded");
        }
    };
    useEffect(() => {
        if (selectedSubject) {
            lastSelectedSubjectRef.current = selectedSubject;
        }
    }, [selectedSubject]);
    useEffect(() => {
        // 兜底恢复：如果学科被异常清空，但仍有练习会话，则恢复到上一次有效学科
        if (!selectedSubject && questions.length > 0 && ['quiz', 'memorize', 'mistakes', 'favorites', 'dashboard'].includes(currentMode)) {
            const fallback = lastSelectedSubjectRef.current;
            if (fallback) {
                setSelectedSubject(fallback);
            }
        }
    }, [selectedSubject, questions.length, currentMode]);
    const openSubjectSelectorModal = ({title, description, options, allowMulti = false, defaultValues = []}) => {
        return new Promise((resolve) => {
            selectorResolveRef.current = resolve;
            setSelectorModal({
                open: true,
                title: title || '选择题库',
                description: description || '',
                allowMulti,
                options: options || [],
                selectedValues: Array.isArray(defaultValues) ? defaultValues : []
            });
        });
    };
    const closeSubjectSelectorModal = (result = null) => {
        setSelectorModal(prev => ({...prev, open: false}));
        if (selectorResolveRef.current) {
            selectorResolveRef.current(result);
            selectorResolveRef.current = null;
        }
    };
    // ==========================================
    // 🚀 优化逻辑 2: 多合一聚合同步 (心跳 + 进度双向同步 + 答题统计 + 版本检查)
    // ==========================================
    const progressDirtyRef = useRef(false);
    const latestSyncDataRef = useRef(null);
    const journalRef = useRef(null);
    const [journalReady,setJournalReady]=useState(false);
    const journalWriteRef=useRef(Promise.resolve());
    const journalFailuresRef=useRef(new Map());
    const loginProgressRef=useRef(null);
    const globalSyncRef=useRef(null);
    const syncTimerRef=useRef(null);
    const syncRetryRef=useRef(0);
    const lastPullRef=useRef(0);
    const initialReadUidRef=useRef(null);
    const journalKey=uid=>'app_progress_journal_v2:'+uid;
    const currentView=()=>normalizeProgress(latestSyncDataRef.current||{});
    const withJournalLock=(uid,fn)=>navigator.locks?navigator.locks.request('qbank-progress-journal:'+uid,fn):fn();
    const persistJournal=(j,mode='local',cloud=null,ack=[])=>{
        const previous=journalRef.current;
        journalRef.current=j;
        progressDirtyRef.current=!!j.pending.length;
        const uid=j.userId;
        const prior=String(previous?.userId)===String(uid)?previous:null;
        journalWriteRef.current=journalWriteRef.current.catch(()=>{}).then(()=>
            writeJournalWithRecovery(journalFailuresRef.current,prior,j,mode,cloud,ack,merge=>
                withJournalLock(uid,async()=>{
                    const stored=await localforage.getItem(journalKey(uid));
                    const next=merge(stored);
                    await localforage.setItem(journalKey(uid),next);
                    return next;
                })
            )
        ).catch(err=>{console.error('进度增量本地保存失败',err);setSyncStatus('error');setSyncMsg('本地进度保存失败');return null;});
        return journalWriteRef.current;
    };
    const applyView=rawView=>{
        const view=normalizeProgress(rawView);
        const snap=latestSyncDataRef.current||{};
        const next={};
        for(const k of FIELDS)next[k]=new Set([...view[k],...Array.from(snap[k]||[]).filter(id=>String(id).startsWith('custom_'))]);
        next.history=[...view.history,...(snap.history||[]).filter(h=>String(h?.questionId).startsWith('custom_'))].sort((x,y)=>Date.parse(y.timestamp)-Date.parse(x.timestamp));
        latestSyncDataRef.current={...snap,...next};
        setBrushedIds(next.brushedIds);setMemorizedIds(next.memorizedIds);setMasteredIds(next.masteredIds);setWrongIds(next.wrongIds);setFavoriteIds(next.favoriteIds);setHistory(next.history);
    };
    function captureProgress(){
        const j=journalRef.current;
        if(!j||String(j.userId)!==String(latestSyncDataRef.current?.currentUser?.id))return j;
        const next=observeJournal(j,currentView());
        if(next!==j)persistJournal({...next,dirtySince:j.dirtySince||Date.now(),lastChange:Date.now()});
        return journalRef.current;
    }
    function scheduleProgressSync(){
        clearTimeout(syncTimerRef.current);
        const j=journalRef.current;
        const snap=latestSyncDataRef.current;
        if(!snap?.currentUser||!snap.hydrated||snap.apiLimitReached||navigator.onLine===false||String(j?.userId)!==String(snap.currentUser.id))return;
        if(!(snap.currentUser.privacy?.cloudSync&&j?.pending.length)&&!(snap.currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length)))return;
        const now=Date.now();
        const due=Math.max(syncRetryRef.current,Math.min((j?.dirtySince||now)+300000,(j?.lastChange||now)+30000));
        syncTimerRef.current=setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),Math.max(0,due-now));
    }

    const applyRemoteVersion = (versionRes) => {
        if (!versionRes?.success) return;
        try {
            localStorage.setItem('app_version_checked_at', String(Date.now()));
        } catch {
            // 忽略 localStorage 异常
        }
        if (versionRes && versionRes.success) {
            const latestVersion = String(versionRes.value || versionRes.version || versionRes.data?.value || '').trim();
            const changelog = versionRes.changelog || versionRes.data?.changelog || '修复了一些已知问题并提升了稳定性。';
            if (isNewerVersion(latestVersion, CURRENT_APP_VERSION) && latestVersion !== dismissedUpdateVersionRef.current) {
                setRemoteVersionInfo({
                    version: latestVersion,
                    log: changelog
                });
                setUpdatePending(true);
            }
        }
    };

    const needsVersionCheck = () => {
        try {
            const lastChecked = Number(localStorage.getItem('app_version_checked_at') || 0);
            return Date.now() - lastChecked >= VERSION_CHECK_INTERVAL;
        } catch {
            return true;
        }
    };

    const performGlobalSync = (options={}) => {
        if(globalSyncRef.current)return globalSyncRef.current;
        const uid=latestSyncDataRef.current?.currentUser?.id;
        const work=()=>runGlobalSync(options);
        const p=(navigator.locks&&uid?navigator.locks.request('qbank-progress-network:'+uid,work):work()).finally(()=>{globalSyncRef.current=null;scheduleProgressSync();});
        globalSyncRef.current=p;
        return p;
    };
    const flushPrivateStats=async(uid,keepalive=false)=>{
        const saved=await writePrivateStats(uid);
        const pending=[...new Map([...saved,...privateStatsBuffer.current].map(item=>[item.attemptId,item])).values()];
        privateStatsBuffer.current=pending;
        if(!api.getCurrentUser()?.privacy?.shareStats){
            if(pending.length)await writePrivateStats(uid,[],pending.map(item=>item.attemptId));
            privateStatsBuffer.current=[];
            return;
        }
        const grouped=new Map();
        for(const item of pending){if(!grouped.has(item.bankId))grouped.set(item.bankId,[]);grouped.get(item.bankId).push(item);}
        for(const [bankId,items] of grouped){
            for(let offset=0;offset<items.length;offset+=100){
                if(String(api.getCurrentUser()?.id)!==String(uid))return;
                const batch=items.slice(offset,offset+100);
                try{
                    const payload=batch.map(({version,attemptId,questionId,isCorrect,statsEpoch})=>({version,attemptId,questionId,isCorrect,statsEpoch}));
                    const response=await api.submitPrivateBankStats(bankId,payload,keepalive?{keepalive:true}:{});
                    if(!response?.success||!Array.isArray(response.statsAck))throw Error('私有题库统计未获服务器确认');
                    const ack=response.statsAck.filter(id=>batch.some(item=>item.attemptId===id));
                    if(ack.length){
                        await writePrivateStats(uid,[],ack);
                        const acknowledged=new Set(ack);
                        privateStatsBuffer.current=privateStatsBuffer.current.filter(item=>!acknowledged.has(item.attemptId));
                    }
                }catch(error){
                    // 题库已删除或授权已撤销时，不再无限重试这批本地匿名统计。
                    if([401,403,404].includes(Number(error?.status))){
                        const discarded=batch.map(item=>item.attemptId);
                        await writePrivateStats(uid,[],discarded);
                        const discardedSet=new Set(discarded);
                        privateStatsBuffer.current=privateStatsBuffer.current.filter(item=>!discardedSet.has(item.attemptId));
                        continue;
                    }
                    throw error;
                }
            }
        }
    };
    const runGlobalSync = async ({
        includeProgress=false,includeStats=false,pullProgress=false,checkVersion=false,heartbeat=true,keepalive=false,manual=false,readOnly=false
    }={})=>{
        const snapshot=latestSyncDataRef.current;
        let j=captureProgress();
        if(!snapshot?.currentUser||!snapshot.hydrated||snapshot.apiLimitReached||!j||navigator.onLine===false)return null;
        if(!manual&&Date.now()<syncRetryRef.current)return null;
        const uid=snapshot.currentUser.id;
        const privacy=api.getCurrentUser()?.privacy;
        if(!privacy?.accepted||api.isCloudSyncPaused())return null;
        const guardState=await api.getResourceStatus();
        if(guardState?.level>=1){includeStats=false;heartbeat=false;checkVersion=false;}
        if(!privacy.cloudSync){includeProgress=false;pullProgress=false;heartbeat=false;}
        if(!privacy.shareStats){
            includeStats=false;statsBuffer.current=[];
            try{
                const pending=await writePrivateStats(uid);
                if(pending.length)await writePrivateStats(uid,[],pending.map(item=>item.attemptId));
            }catch(error){console.warn('清理未共享的私有题库统计失败',error);}
            privateStatsBuffer.current=[];
        }
        if(String(j.userId)!==String(uid))return null;
        const durable=await journalWriteRef.current;
        const disk=durable===null?null:await localforage.getItem(journalKey(uid)).catch(()=>null);
        if(String(api.getCurrentUser()?.id)!==String(uid))return null;
        if(disk?.view&&Array.isArray(disk.pending)&&String(disk.userId)===String(uid)){
            const local=captureProgress();
            const pending=coalesceOps(disk.pending,local.pending.filter(o=>!j.pending.some(x=>x.id===o.id)));
            j={...disk,view:applyOps(disk.view,pending),pending};
            journalRef.current=j;progressDirtyRef.current=!!pending.length;applyView(j.view);
        }
        if(readOnly||(privacy.cloudSync&&needsInitialProgressRead(j.view,initialReadUidRef.current===String(uid)))){
            if(!privacy.cloudSync)return null;
            try{
                setSyncStatus('uploading');setSyncMsg('正在读取云端学习记录…');
                const cloud=parseProgressRead(await api.getUserProgress());
                if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
                const latest=captureProgress();
                const next={...latest,view:reconcileProgress(cloud,latest.view,latest.pending),lastPull:Date.now()};
                applyView(next.view);
                const saved=await persistJournal(next,'remote',cloud,[]);
                if(!saved)throw Error('本地进度保存失败，未完成恢复');
                if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
                // Keep edits observed while the read request was in flight.
                const current=journalRef.current;
                const pending=coalesceOps(saved.pending,current.pending);
                const restored={...saved,pending,view:applyOps(saved.view,pending)};
                journalRef.current=restored;
                progressDirtyRef.current=!!pending.length;
                applyView(restored.view);
                lastPullRef.current=restored.lastPull;
                initialReadUidRef.current=String(uid);
                syncRetryRef.current=0;
                invalidateReportBundleCache();
                setSyncStatus('success');setSyncMsg('已读取云端学习记录');
                return {success:true,progress:cloud};
            }catch(e){
                syncRetryRef.current=Date.now()+60000;
                checkApiLimitError(e);
                setSyncStatus('error');setSyncMsg('云端记录读取失败，本地数据保留');
                return null;
            }
        }
        const ops=includeProgress?j.pending.slice(0,keepalive?100:1500):[];
        if(includeStats){
            try{const saved=await writeStats(uid);if(String(api.getCurrentUser()?.id)!==String(uid))return null;statsBuffer.current=[...new Map([...saved,...statsBuffer.current.filter(x=>statsOwnerRef.current===String(uid))].map(x=>[x.attemptId,x])).values()];statsOwnerRef.current=String(uid);}catch(err){console.warn('读取待同步答题统计失败',err);}
            try{await flushPrivateStats(uid,keepalive);}catch(err){console.warn('私有题库匿名统计上报失败，稍后重试',err);}
        }
        const stats=includeStats?statsBuffer.current.slice(0,50):[];
        if(!ops.length&&!stats.length&&!pullProgress&&!checkVersion&&!heartbeat)return null;
        // Never acknowledge pending progress or stats until the server confirms.
        const payload={heartbeat,pullProgress:pullProgress||!!ops.length,checkVersion,stats:stats.length?stats:null,progressOps:ops.length||pullProgress?ops:null};
        if(keepalive&&new TextEncoder().encode(JSON.stringify(payload)).length>60000)return null;
        try{
            if(ops.length&&!keepalive){setSyncStatus('uploading');setSyncMsg('同步中…');}
            const res=await api.syncAll(payload,keepalive?{keepalive:true}:{});
            if(!res?.success)throw Error('服务器未确认同步');
            if(String(api.getCurrentUser()?.id)!==String(uid)||String(journalRef.current?.userId)!==String(uid))return null;
            if(stats.length){
                if(!Array.isArray(res.statsAck)||stats.some(s=>!res.statsAck.includes(s.attemptId)))throw Error('答题统计未获确认，请先更新后端');
                const ids=new Set(res.statsAck);
                await writeStats(uid,[],res.statsAck);
                if(String(api.getCurrentUser()?.id)!==String(uid))return null;
                statsBuffer.current=statsBuffer.current.filter(s=>!ids.has(s.attemptId));
                // Invalidate only affected subjects; next ranking visit can refresh normally.
                for(const subjectId of new Set(stats.map(s=>getQuestionSubjectId(s.questionId)).filter(Boolean))){
                    delete rankingCacheRef.current[subjectId];
                    try{localStorage.removeItem('app_ranking_cache_'+subjectId);}catch{}
                }
            }
            if(payload.progressOps!==null)validateProgressSync(res,ops);
            if(res.onlineCount!==undefined)setOnlineCount(res.onlineCount);
            if(heartbeat)lastHeartbeatAtRef.current=Date.now();
            if(payload.progressOps!==null){
                const latest=captureProgress();
                const pending=acknowledgeOps(latest.pending,res.ack);
                const view=reconcileProgress(res.progress,latest.view,pending);
                const next={...latest,view,pending,lastPull:Date.now(),dirtySince:pending.length?latest.dirtySince:0,lastChange:pending.length?latest.lastChange:0};
                lastPullRef.current=next.lastPull;
                applyView(view);
                const saved=await persistJournal(next,'remote',res.progress,res.ack);
                if(!saved)throw Error('云端已确认，本地进度保存失败');
                invalidateReportBundleCache();
                if(!keepalive){setSyncStatus('success');setSyncMsg(pending.length?'已同步，仍有待上传记录':'同步成功');}
            }
            syncRetryRef.current=0;
            if((res?.resourceStatus||guardState)?.level===1&&!keepalive){setSyncStatus('success');setSyncMsg('资源预警：统计与在线状态已暂停，学习进度仍可同步');}
            if(checkVersion&&res.appVersion)applyRemoteVersion(res.appVersion);
            return res;
        }catch(e){
            if(e?.code==='RESOURCE_PROTECTION_ACTIVE'){
                const resetAt=Date.parse(e.resourceStatus?.resetAt||'');
                syncRetryRef.current=Math.max(Date.now()+5*60*1000,Number.isFinite(resetAt)?resetAt+60_000:0);
                if(!keepalive){setSyncStatus('error');setSyncMsg('服务器资源保护中，云同步暂时暂停；本地进度已保存，额度恢复后自动补传');}
                return null;
            }
            syncRetryRef.current=Date.now()+60000;
            checkApiLimitError(e);
            console.error('普通题库同步失败',e);
            if(!keepalive){setSyncStatus('error');setSyncMsg(e.message||'同步失败，本地记录保留');}
            return null;
        }
    };

    useLayoutEffect(()=>{
        latestSyncDataRef.current={currentUser,hydrated,apiLimitReached,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,history};
        if(journalRef.current&&journalReady){
            const before=journalRef.current;
            const after=captureProgress();
            if(after!==before)scheduleProgressSync();
        }
    },[currentUser,hydrated,apiLimitReached,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,history,journalReady]);
    useEffect(()=>{
        if(!currentUser||!hydrated)return;
        const uid=currentUser.id;
        let cancelled=false;
        setJournalReady(false);
        if(statsOwnerRef.current!==String(uid)){statsOwnerRef.current=String(uid);statsBuffer.current=[];privateStatsBuffer.current=[];}
        if(currentUser.privacy?.shareStats){
            writeStats(uid).then(saved=>{if(!cancelled&&statsOwnerRef.current===String(uid)){statsBuffer.current=[...new Map([...saved,...statsBuffer.current].map(x=>[x.attemptId,x])).values()];scheduleProgressSync();}}).catch(err=>console.warn('答题统计恢复失败',err));
            writePrivateStats(uid).then(saved=>{if(!cancelled&&statsOwnerRef.current===String(uid)){privateStatsBuffer.current=[...new Map([...saved,...privateStatsBuffer.current].map(x=>[x.attemptId,x])).values()];scheduleProgressSync();}}).catch(err=>console.warn('私有题库统计恢复失败',err));
        }else{
            writePrivateStats(uid).then(saved=>writePrivateStats(uid,[],saved.map(item=>item.attemptId))).then(()=>{if(!cancelled)privateStatsBuffer.current=[];}).catch(err=>console.warn('清理未共享的私有题库统计失败',err));
        }
        const initialLocal=currentView();
        (async()=>{
            let saved=await localforage.getItem(journalKey(uid));
            if(cancelled)return;
            const local=currentView();
            let owner=null;try{owner=localStorage.getItem('qbank_progress_owner');}catch{}
            let j=saved?.view&&Array.isArray(saved.pending)?saved:makeJournal(owner&&owner!==String(uid)?{}:local);
            if(saved?.view){const edits=diffProgress(initialLocal,local);j={...j,view:applyOps(j.view,edits),pending:coalesceOps(j.pending,edits)};}
            j={...j,userId:uid};
            try{localStorage.setItem('qbank_progress_owner',String(uid));}catch{}
            const initial=loginProgressRef.current;
            const hasLoginProgress=initial&&String(initial.uid)===String(uid);
            if(hasLoginProgress){
                j.view=reconcileProgress(initial.progress,j.view,j.pending);
                j.lastPull=Date.now();loginProgressRef.current=null;
            }
            lastPullRef.current=j.lastPull||0;
            // The account journal is the durable source for pending removals and additions after reload.
            applyView(j.view);
            const stored=await persistJournal(j,hasLoginProgress?'remote':'init',hasLoginProgress?initial.progress:null);
            if(stored&&journalRef.current===j){journalRef.current=stored;progressDirtyRef.current=!!stored.pending.length;applyView(stored.view);}
            if(cancelled)return;
            setJournalReady(true);
        })().catch(e=>{console.error('进度日志加载失败',e);setSyncStatus('error');setSyncMsg('本地进度日志读取失败');});
        return ()=>{cancelled=true;clearTimeout(syncTimerRef.current);};
    },[currentUser?.id,hydrated]);
    useEffect(()=>{
        if(!currentUser||!hydrated||!journalReady||String(journalRef.current?.userId)!==String(currentUser.id))return;
        const refresh=()=>{
            if(document.hidden||navigator.onLine===false||api.isCloudSyncPaused())return;
            const uid=String(currentUser.id);
            if(api.getCurrentUser()?.privacy?.cloudSync&&needsInitialProgressRead(journalRef.current?.view,initialReadUidRef.current===uid)){
                performGlobalSync({readOnly:true,heartbeat:false});return;
            }
            const dirty=(currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length>0||privateStatsBuffer.current.length>0));
            const due=Date.now()-lastPullRef.current>=INITIAL_SYNC_COOLDOWN;
            if(dirty||due)performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true,checkVersion:needsVersionCheck()});
        };
        refresh();
        const recoveryTimer=setInterval(()=>{
            if(needsInitialProgressRead(journalRef.current?.view,initialReadUidRef.current===String(currentUser.id)))refresh();
        },60000);
        const markActive=()=>{lastActiveAtRef.current=Date.now();};
        const timer=setInterval(()=>{
            if(document.hidden)return;
            if((currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length))){performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true});return;}
            if(Date.now()-lastActiveAtRef.current<HEARTBEAT_IDLE_LIMIT&&Date.now()-lastHeartbeatAtRef.current>=HEARTBEAT_IDLE_LIMIT)performGlobalSync({pullProgress:true,heartbeat:true});
        },5*60*1000);
        const flushOnLeave=()=>{if((currentUser.privacy?.cloudSync&&progressDirtyRef.current)||(currentUser.privacy?.shareStats&&(statsBuffer.current.length||privateStatsBuffer.current.length)))performGlobalSync({includeProgress:true,includeStats:true,heartbeat:false,keepalive:true});};
        const visibility=()=>{if(document.hidden)flushOnLeave();else refresh();};
        window.addEventListener('pointerdown',markActive,{passive:true});
        window.addEventListener('keydown',markActive,{passive:true});
        window.addEventListener('focus',refresh);
        window.addEventListener('online',refresh);
        window.addEventListener('qbank:cloud-sync-ready',refresh);
        window.addEventListener('pagehide',flushOnLeave);
        document.addEventListener('visibilitychange',visibility);
        scheduleProgressSync();
        return ()=>{
            clearInterval(timer);clearInterval(recoveryTimer);clearTimeout(syncTimerRef.current);
            window.removeEventListener('pointerdown',markActive);window.removeEventListener('keydown',markActive);
            window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);
            window.removeEventListener('qbank:cloud-sync-ready',refresh);
            window.removeEventListener('pagehide',flushOnLeave);document.removeEventListener('visibilitychange',visibility);
        };
    },[currentUser?.id,currentUser?.privacy?.cloudSync,currentUser?.privacy?.shareStats,hydrated,journalReady]);
    // ==========================================
    // 🚀 优化逻辑 3: 互动内容批量滑窗加载 + 2小时持久化缓存
    // ==========================================
    const isCustomQuestionId = (questionId) => String(questionId || '').startsWith('custom_');
    // Public discussions are retired; question details now use only bank explanations.
    const loadQuestionThread = async () => {};
    // 搜索功能状态
    const [searchKeyword, setSearchKeyword] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [showSearchResults, setShowSearchResults] = useState(false);
    const [searchFilters, setSearchFilters] = useState({
        lectureId: 0,
        type: 'all',
        includeAnswered: true,
        includeUnanswered: true,
        onlyFavorites: false
    });
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    // --- 数据加载工具 ---
    const MAX_EXCEL_FILE_SIZE = 5 * 1024 * 1024;
    const EXCEL_PARSE_TIMEOUT = 10000;
    const safeParseXLSX = async (data) => {
        if (data.byteLength > MAX_EXCEL_FILE_SIZE) {
            throw new Error(`File too large: ${data.byteLength} bytes (max: ${MAX_EXCEL_FILE_SIZE})`);
        }
        const XLSX = await import('xlsx');
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                reject(new Error('Excel parsing timeout - possible ReDoS attack'));
            }, EXCEL_PARSE_TIMEOUT);
            try {
                const workbook = XLSX.read(data, {type: 'array'});
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const rawData = XLSX.utils.sheet_to_json(worksheet, {header: 1});
                clearTimeout(timeoutId);
                resolve(rawData);
            } catch (error) {
                clearTimeout(timeoutId);
                reject(error);
            }
        });
    };
    const fetchLectureArrayBuffer = async (lecture) => {
        // 直接读取同源本地 public 目录，几十毫秒内极速完成，抛弃外部 GitHub 和云存储链接
        const urls = [`/${encodeURIComponent(lecture.file)}`];
        const errors = [];
        for (const url of urls) {
            if (!url) continue;
            try {
                const res = await fetch(url);
                if (!res.ok) {
                    errors.push(`HTTP ${res.status}`);
                    continue;
                }
                const arrayBuffer = await res.arrayBuffer();
                return new Uint8Array(arrayBuffer);
            } catch (e) {
                errors.push(e.message);
            }
        }
        return Promise.reject(new Error(`所有本地题库源均不可用: ${errors.join(' | ')}`));
    };
    useEffect(() => {
        // 版本检测独立于课程页面与登录状态，登录及同步返回的版本仍可复用。
        if (apiLimitReached) return;
        const checkVersion = async () => {
            if (document.hidden || navigator.onLine === false || versionRequestRef.current || !needsVersionCheck()) return;
            if (Date.now() - lastVersionAttemptRef.current < 60 * 1000) return;
            lastVersionAttemptRef.current = Date.now();
            versionRequestRef.current = true;
            try {
                const res = await api.getSystemConfig('app_version');
                applyRemoteVersion(res);
            } catch (e) {
                console.warn('[Version Check] 检查更新跳过:', e.message);
            } finally {
                versionRequestRef.current = false;
            }
        };
        const timer = setTimeout(checkVersion, 3000);
        const interval = setInterval(checkVersion, 5 * 60 * 1000);
        window.addEventListener('focus', checkVersion);
        window.addEventListener('online', checkVersion);
        document.addEventListener('visibilitychange', checkVersion);
        return () => {
            clearTimeout(timer);
            clearInterval(interval);
            window.removeEventListener('focus', checkVersion);
            window.removeEventListener('online', checkVersion);
            document.removeEventListener('visibilitychange', checkVersion);
        };
    }, [apiLimitReached]);
    // --- Hooks (本地数据加载) ---
    useEffect(() => {
        let cancelled=false;
        setHydrationError(false);
        setHydrationProgress({percent:0,detail:'正在连接本地数据库…'});
        const loadLocal = async () => {
            try {
                const recordLabels={
                    app_brushedIds:'已刷题记录',
                    app_memorizedIds:'已背诵记录',
                    app_masteredIds:'已掌握记录',
                    app_correctStreaks:'连续答对次数',
                    app_wrongIds:'错题记录',
                    app_favoriteIds:'收藏记录',
                    app_history:'答题历史',
                    app_custom_notes:'个人笔记',
                    custom_subjects_list:'自定义题库列表'
                };
                const snapshot = await readStudySnapshot({
                    app_brushedIds: [], app_memorizedIds: [], app_masteredIds: [],
                    app_correctStreaks: {}, app_wrongIds: [], app_favoriteIds: [],
                    app_history: [], app_custom_notes: {}, custom_subjects_list: [],
                }, {
                    readIndexed: key => localforage.getItem(key),
                    readLegacy: key => localStorage.getItem(key),
                }, ({key,completed,total}) => {
                    if(cancelled)return;
                    setHydrationProgress({
                        percent:Math.round((completed/Math.max(total,1))*68),
                        detail:`正在读取${recordLabels[key]||'学习数据'}（${completed}/${total}）`
                    });
                });
                if(cancelled)return;
                setHydrationProgress({percent:70,detail:'正在恢复答题记录、错题与收藏状态…'});
                setBrushedIds(normalizeSet(snapshot.app_brushedIds));
                setMemorizedIds(normalizeSet(snapshot.app_memorizedIds));
                setMasteredIds(normalizeSet(snapshot.app_masteredIds));
                setCorrectStreaks(normalizeCorrectStreaks(snapshot.app_correctStreaks));
                setWrongIds(normalizeSet(snapshot.app_wrongIds));
                setFavoriteIds(normalizeSet(snapshot.app_favoriteIds));
                setHistory(migrateHanziHistory(snapshot.app_history));
                setCustomNotes(migrateHanziNotes(snapshot.app_custom_notes));
                setHydrationProgress({percent:76,detail:'正在恢复上次答题位置…'});
                const migratedSess = await migrateLegacyLastSession();
                if(cancelled)return;
                if (migratedSess?.subjectId) {
                    loadedSessionSubjectsRef.current.add(migratedSess.subjectId);
                    setLastSessions(prev => (
                        mutatedSessionSubjectsRef.current.has(migratedSess.subjectId)
                            ? prev
                            : { ...prev, [migratedSess.subjectId]: migratedSess }
                    ));
                }
                const customSubs = normalizeCustomSubjects(snapshot.custom_subjects_list);
                setCustomSubjects(customSubs);

                // 补全遗留自定义题库的题量，并逐项反馈实际读取进度。
                const counts = {};
                let hasChanges = false;
                if(customSubs.length===0){
                    setHydrationProgress({percent:94,detail:'正在准备题库列表…'});
                }
                for (let index=0;index<customSubs.length;index++) {
                    const s=customSubs[index];
                    if(cancelled)return;
                    setHydrationProgress({
                        percent:82+Math.round(((index+1)/customSubs.length)*12),
                        detail:`正在检查自定义题库：${s.name||s.shortName||s.id}（${index+1}/${customSubs.length}）`
                    });
                    if (s && s.id) {
                        if (s.questionCount) {
                            counts[s.id] = s.questionCount;
                        } else {
                            try {
                                const data = await localforage.getItem(getBankCacheKey(s.id));
                                if (data) {
                                    const total = Object.values(data).flat().length;
                                    counts[s.id] = total;
                                    s.questionCount = total;
                                    hasChanges = true;
                                }
                            } catch (err) {
                                console.warn('Failed to load count for custom subject:', s.id, err);
                            }
                        }
                    }
                }
                if(cancelled)return;
                setCustomSubjectCounts(counts);
                if (hasChanges) {
                    setHydrationProgress({percent:97,detail:'正在保存自定义题库信息…'});
                    await safeSet('custom_subjects_list', customSubs);
                    setCustomSubjects([...customSubs]);
                }

                if(!cancelled){
                    setHydrationProgress({percent:100,detail:'本地学习数据已恢复'});
                    setHydrated(true);
                }
            } catch (e) {
                console.error('本地学习记录读取失败，已停止写入和同步',e);
                if(!cancelled)setHydrationError(true);
            }
        };
        loadLocal();
        return ()=>{cancelled=true;};
    }, [hydrationAttempt]);
    const handleDeleteCustomSubject = async (e, subjectId) => {
        e.stopPropagation();
        if (!confirm("确定要删除该自定义学科吗？此操作不可恢复，且该学科的本地刷题进度也会被清除。")) return;
        const updated = customSubjects.filter(s => s.id !== subjectId);
        setCustomSubjects(updated);
        await safeSet('custom_subjects_list', normalizeCustomSubjects(updated));
        await localforage.removeItem(getBankCacheKey(subjectId)).catch(console.warn);
        await localforage.removeItem(getBankCacheVersionKey(subjectId)).catch(console.warn);
        try {
            localStorage.removeItem(getBankCacheKey(subjectId));
            localStorage.removeItem(getBankCacheVersionKey(subjectId));
        } catch {
            // 忽略 localStorage 清理异常
        }
        
        // 物理清理本地进度中该学科的题目
        const updatedBrushed = new Set(Array.from(brushedIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedMemorized = new Set(Array.from(memorizedIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedMastered = new Set(Array.from(masteredIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedWrong = new Set(Array.from(wrongIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedFavorite = new Set(Array.from(favoriteIds).filter(id => id && !id.startsWith(subjectId)));
        const updatedHistory = history.filter(h => h && h.questionId && !h.questionId.startsWith(subjectId));
        setBrushedIds(updatedBrushed);
        setMemorizedIds(updatedMemorized);
        setMasteredIds(updatedMastered);
        setCorrectStreaks(prev => {
            const next = {};
            for (const [qid, count] of Object.entries(prev)) {
                if (qid && !qid.startsWith(subjectId)) next[qid] = count;
            }
            return next;
        });
        setWrongIds(updatedWrong);
        setFavoriteIds(updatedFavorite);
        setHistory(updatedHistory);
        setSubjectLastSession(subjectId, null);

        if (selectedSubject === subjectId) {
            setSelectedSubject(null);
            setAllQuestionBank({});
            setBankStatus('idle');
        }
    };
    // 私有题库的题干与选项不得进入本地历史记录；清理旧版本可能留下的明文。
    useEffect(()=>{
        if(!hydrated)return;
        setHistory(previous=>{
            let changed=false;
            const next=previous.map(item=>{
                const safe=sanitizePrivateHistoryEntry(item);
                if(safe!==item)changed=true;
                return safe;
            });
            return changed?next:previous;
        });
    },[hydrated]);
    // 答案修订后，只清理依赖旧答案的状态；收藏、已刷记录和历史继续保留。
    const privateAnswerRevisionChecksRef=useRef(new Set());
    useEffect(()=>{
        if(!hydrated||!journalReady||!currentUser?.id||!activePrivateBankSummary||bankStatus!=='ready')return;
        if(currentUser?.privacy?.cloudSync&&initialReadUidRef.current!==String(currentUser.id))return;
        const bankId=activePrivateBankSummary.bankId;
        const version=Math.max(1,Number(activePrivateBankSummary.version)||Number(currentSubject?.version)||1);
        const uid=String(currentUser.id);
        const checkKey=uid+':'+bankId+':'+version;
        if(privateAnswerRevisionChecksRef.current.has(checkKey))return;
        privateAnswerRevisionChecksRef.current.add(checkKey);
        let cancelled=false;
        (async()=>{
            const storageKey='private_bank_answer_revision_seen_v1:'+uid+':'+bankId;
            const seenVersion=Math.max(1,Number(await safeGet(storageKey,1))||1);
            if(cancelled)return;
            const {resetWrongIds,resetMasteryIds,resetMemorizedIds}=getPrivateBankAnswerRevisionResets(
                activePrivateBankSummary.questions,
                history,
                seenVersion
            );
            const keepUnchanged=ids=>previous=>new Set([...previous].filter(id=>!ids.has(id)));
            if(resetWrongIds.size)setWrongIds(keepUnchanged(resetWrongIds));
            if(resetMasteryIds.size){
                setMasteredIds(keepUnchanged(resetMasteryIds));
                setCorrectStreaks(previous=>Object.fromEntries(Object.entries(previous).filter(([id])=>!resetMasteryIds.has(id))));
            }
            if(resetMemorizedIds.size)setMemorizedIds(keepUnchanged(resetMemorizedIds));
            await safeSet(storageKey,version);
        })().catch(error=>console.warn('私有题库答案修订进度迁移失败',error));
        return ()=>{
            cancelled=true;
            privateAnswerRevisionChecksRef.current.delete(checkKey);
        };
    },[hydrated,journalReady,currentUser?.id,currentUser?.privacy?.cloudSync,selectedSubject,currentSubject?.version,activePrivateBankSummary,bankStatus,history,syncStatus]);
    // 去重题目的旧 ID 会作为密文别名随题库下发；云同步读取完成后，将所有用户的旧进度并入保留题目。
    useEffect(()=>{
        const aliases=activePrivateBankSummary?.questionAliases;
        if(!hydrated||!journalReady||!currentUser?.id||!activePrivateBankSummary||bankStatus!=='ready'||!Array.isArray(aliases)||!aliases.length)return;
        if(currentUser?.privacy?.cloudSync&&initialReadUidRef.current!==String(currentUser.id))return;
        // Do not permanently mark a bank/version as migrated: cloud sync may
        // restore older-device progress later. Re-run only while legacy IDs exist.
        const hasLegacyProgress=aliases.some(alias=>
            brushedIds.has(alias.fromId)||memorizedIds.has(alias.fromId)||masteredIds.has(alias.fromId)
            ||wrongIds.has(alias.fromId)||favoriteIds.has(alias.fromId)
            ||Object.prototype.hasOwnProperty.call(correctStreaks,alias.fromId)
            ||Object.prototype.hasOwnProperty.call(answerResults,alias.fromId)
            ||history.some(item=>item?.questionId===alias.fromId)
        );
        if(!hasLegacyProgress)return;
        try{
            const migrated=migratePrivateBankProgressAliases({
                brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,correctStreaks,history
            },aliases);
            setBrushedIds(migrated.brushedIds);
            setMemorizedIds(migrated.memorizedIds);
            setMasteredIds(migrated.masteredIds);
            setWrongIds(migrated.wrongIds);
            setFavoriteIds(migrated.favoriteIds);
            setCorrectStreaks(migrated.correctStreaks);
            setHistory(migrated.history);
            setAnswerResults(previous=>{
                let next=previous;
                for(const alias of aliases){
                    if(!Object.prototype.hasOwnProperty.call(previous,alias.fromId))continue;
                    if(next===previous)next={...previous};
                    if(next[alias.toId]===undefined)next[alias.toId]=next[alias.fromId];
                    delete next[alias.fromId];
                }
                return next;
            });
        }catch(error){
            console.warn('私有题库重复题进度合并失败',error);
        }
    },[hydrated,journalReady,currentUser?.id,currentUser?.privacy?.cloudSync,activePrivateBankSummary,bankStatus,brushedIds,memorizedIds,masteredIds,wrongIds,favoriteIds,correctStreaks,history,answerResults,syncStatus]);
    // 保存本地数据 (Hooks)
    useEffect(() => {
        if (hydrated) safeSet('app_brushedIds', Array.from(brushedIds));
    }, [brushedIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_memorizedIds', Array.from(memorizedIds));
    }, [memorizedIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_masteredIds', Array.from(masteredIds));
    }, [masteredIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_correctStreaks', correctStreaks);
    }, [correctStreaks, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_wrongIds', Array.from(wrongIds));
    }, [wrongIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_favoriteIds', Array.from(favoriteIds));
    }, [favoriteIds, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_history', history.map(sanitizePrivateHistoryEntry));
    }, [history, hydrated]);
    useEffect(() => {
        if (hydrated) safeSet('app_custom_notes', customNotes);
    }, [customNotes, hydrated]);
    useEffect(() => {
        if (!hydrated || !selectedSubject || selectedSubject.startsWith('private-') || selectedSubject.startsWith('trial-')) return;
        if (loadedSessionSubjectsRef.current.has(selectedSubject)) return;
        let cancelled = false;
        const targetSubjectId = selectedSubject;
        loadSubjectLastSession(targetSubjectId)
            .then((sess) => {
                if (cancelled || mutatedSessionSubjectsRef.current.has(targetSubjectId)) return;
                loadedSessionSubjectsRef.current.add(targetSubjectId);
                if (sess) {
                    setLastSessions(prev => ({ ...prev, [targetSubjectId]: sess }));
                }
            })
            .catch(console.error);
        return () => {
            cancelled = true;
        };
    }, [selectedSubject, hydrated]);
    useEffect(() => {
        if (!hydrated) return;
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        if (!targetSubjectId || (String(targetSubjectId).startsWith('private-')&&!activePrivateBankSummary)) return;
        if (!shouldPersistSession({ mode: currentMode, questions, currentIndex, answerResults })) return;
        cancelSessionSaveRef.current?.();
        const snapshot = {
            subjectId: targetSubjectId,
            mode: currentMode,
            questions,
            currentIndex,
            quizConfig,
            answerResults,
            selectedByQuestion,
            fillInputsByQuestion,
            updatedAt: Date.now()
        };
        const cancel = scheduleSessionSave(() => setSubjectLastSession(targetSubjectId, snapshot));
        cancelSessionSaveRef.current = cancel;
        return () => {
            cancel();
            cancelSessionSaveRef.current = null;
        };
    }, [hydrated, selectedSubject, currentMode, questions, currentIndex, quizConfig, answerResults, selectedByQuestion, fillInputsByQuestion,activePrivateBankSummary,currentUser?.id,currentSubject?.version]);
    // 迁移旧缓存 (to subject-specific keys)
    useEffect(() => {
        (async () => {
            try {
                const oldKeys = ['hf_question_bank', 'hf_bank_version'];
                for (const k of oldKeys) {
                    const val = await localforage.getItem(k);
                    if (val) {
                        if (k === 'hf_question_bank' && typeof val === 'object') {
                            const newKey = getBankCacheKey('innovation');
                            const existing = await safeGet(newKey);
                            if (!existing) {
                                await safeSet(newKey, Object.fromEntries(Object.entries(val).map(([id,items])=>[id,Array.isArray(items)?items.map(withInnovationReview):items])));
                                await safeSet(getBankCacheVersionKey('innovation'), 0);
                            }
                        }
                        await localforage.removeItem(k).catch(() => {});
                        try {
                            localStorage.removeItem(k);
                        } catch {
                            // 忽略 localStorage 清理异常
                        }
                    }
                }
            } catch (err) {
                console.warn('Migration step failed', err);
            }
        })();
    }, []);
    // 加载题库 (subject-aware)
    useEffect(() => {
        if (!selectedSubject) return;
        let cancelled=false;
        const subject = trialSubject?.id===selectedSubject?trialSubject:getSubjectById(allSubjects, selectedSubject);
        if (!subject || (subject.privateBank && !currentUser?.id && !subject.trialOnly)) return;
        if(subject.trialOnly){
            setBankStatus('loading');setBankProgress('正在准备固定试用题…');setBankPercent(55);setBankProgressIndeterminate(true);
            setAllQuestionBank(subject.questionBank||{});
            setErrorMsg(null);setBankStatus('ready');setBankProgress('固定试用题已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
            return ()=>{cancelled=true;};
        }
        const cacheKey = subject.privateBank ? null : getBankCacheKey(selectedSubject);
        const cacheVerKey = subject.privateBank ? null : getBankCacheVersionKey(selectedSubject);
        const isValidBank = (bank) => {
            if (!bank || typeof bank !== 'object') return false;
            const chapters = Object.values(bank);
            if (!chapters.length) return false;
            const firstChapter = chapters[0];
            if (!Array.isArray(firstChapter) || firstChapter.length === 0) return false;
            const item = firstChapter[0];
            return !!(item && typeof item === 'object' && item.id && Array.isArray(item.options));
        };
        const tryRepairBank = (bank) => {
            try {
                const repaired = {};
                Object.keys(bank || {}).forEach(k => {
                    const arr = Array.isArray(bank[k]) ? bank[k] : [];
                    repaired[k] = arr.map((x, i) => ({
                        id: x.id || `L${k}-${i}`,
                        type: x.type || 'single',
                        question: x.question || String(x.q || x.title || ''),
                        options: Array.isArray(x.options) ? x.options : (Array.isArray(x.opts) ? x.opts : []),
                        rawAnswer: Array.isArray(x.rawAnswer) ? x.rawAnswer : (Array.isArray(x.answer) ? x.answer : []),
                        explanation: x.explanation || x.exp || '',
                        ...(Array.isArray(x.memoryKeywords)?{memoryKeywords:x.memoryKeywords}:{}),
                        ...(x.masteryEligible === false ? {masteryEligible:false} : {}),
                        category: x.category || '',
                        lectureId: Number(k)
                    })).filter(q => q.question && q.options && q.options.length > 0);
                });
                return repaired;
            } catch {
                return null;
            }
        };
        const setBankStep=(percent,message)=>{
            if(cancelled)return;
            setBankPercent(percent);
            setBankProgress(message);
            setBankProgressIndeterminate(true);
        };
        const downloads=new AbortController();
        const fetchBankJson=async(url,label)=>{
            if(cancelled)return null;
            setBankStep(12,`正在下载${label}文件…`);
            const response=await fetch(url,{cache:'no-cache',signal:downloads.signal});
            if(cancelled)return null;
            if(!response.ok)throw new Error(`HTTP ${response.status}`);
            setBankStep(58,`文件已下载，正在解析${label}…`);
            const data=await response.json();
            if(cancelled)return null;
            return data;
        };
        const loadBankData = async () => {
            await new Promise(r => setTimeout(r, 100));
            if (cancelled) return;
            setBankStatus('loading');
            setBankPercent(3);
            setBankProgressIndeterminate(true);
            try {
                setBankStep(4,subject.privateBank?'正在准备本次临时解密会话…':'正在检查本地题库缓存…');
                // 内置题库先读版本，跳过过期正文的反序列化。自建题库没有版本门槛。
                const cachedVer = subject.privateBank || subject.isCustom ? null : await safeGet(cacheVerKey);
                if (cancelled) return;
                const readBody = !subject.privateBank && (subject.isCustom || Number(cachedVer) === BANK_CACHE_VERSION);
                const cachedBank = readBody ? await safeGet(cacheKey) : null;
                if (cancelled) return;
                
                if (subject.isCustom) {
                    if (cachedBank && isValidBank(cachedBank)) {
                        const upgraded=enrichCustomBank(cachedBank);
                        if (cancelled) return;
                        setAllQuestionBank(upgraded);
                        if(upgraded!==cachedBank)await safeSet(cacheKey,upgraded);
                        if (cancelled) return;
                        setBankStatus('ready');
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    }
                    if (subject.questionBank && isValidBank(subject.questionBank)) {
                        const upgraded=enrichCustomBank(subject.questionBank);
                        if (cancelled) return;
                        setAllQuestionBank(upgraded);
                        setBankStatus('ready');
                        await safeSet(cacheKey, upgraded);
                        if (cancelled) return;
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    }
                    throw new Error("自定义题库本地缓存为空或已损坏，请重新上传。");
                }
                
                if (subject.privateBank) {
                    let worker=null;
                    try {
                        setBankStep(16,'正在优先检查本机离线授权…');
                        worker=createPrivateBankWorker(subject.bankId);
                        let summary=null,bankMetadata=null,offlineLeaseExpiresAt=null,offlineStatus=null,usedOffline=false;
                        try{
                            const offline=await worker.loadOffline(currentUser?.id);
                            summary=offline.summary;
                            bankMetadata=offline.bank;
                            offlineLeaseExpiresAt=offline.leaseExpiresAt;
                            usedOffline=true;
                        }catch{
                            if(cancelled){worker.dispose();return;}
                            setBankStep(24,'本机没有有效离线授权，正在联网获取题库…');
                            const session=await worker.createReadSession(currentUser?.id);
                            if(cancelled){worker.dispose();return;}
                            let response;
                            try{
                                response=await api.getPrivateBankSession(subject.bankId,{
                                    sessionId:session.sessionId,
                                    clientPublicKey:session.clientPublicKey,
                                    ...(session.deviceId?{deviceId:session.deviceId}:{})
                                });
                                if(!response){
                                    const authError=new Error('登录状态已失效，请联网重新登录后再访问私有题库');
                                    authError.status=401;
                                    throw authError;
                                }
                            }catch(error){
                                if([403,404].includes(Number(error?.status))){
                                    await worker.clearOffline(currentUser?.id).catch(()=>{});
                                }
                                throw error;
                            }
                            if(cancelled){worker.dispose();return;}
                            setBankStep(76,'正在独立 Worker 中解密题库并保存加密离线副本…');
                            summary=await worker.load(response);
                            offlineStatus=await worker.getOfflineStatus();
                            bankMetadata=response.bank;
                            if(!summary?.questionCount)throw new Error('题库内容为空');
                        }
                        if(!summary?.questionCount)throw new Error('题库内容为空');
                        if(cancelled){worker.dispose();return;}
                        const previous=privateBankWorkerRef.current;
                        privateBankWorkerRef.current=worker;setPrivateBankProvider(worker);setPrivateBankSummary(summary);
                        if(previous&&previous!==worker)previous.dispose();
                        addPrivateSubject({...bankMetadata,lectures:summary.chapters.map(ch=>({id:ch.id,name:ch.name}))});
                        setAllQuestionBank({});setBankStatus('ready');
                        setPrivateBankAccessMode(usedOffline
                            ?{mode:'offline',offlineReady:true,expiresAt:offlineLeaseExpiresAt,checking:true}
                            :{mode:'online',offlineReady:Boolean(offlineStatus?.offlineReady),expiresAt:offlineStatus?.expiresAt});
                        setBankProgress(usedOffline
                            ?'离线题库已就绪，正在后台检查在线授权…'
                            :'私有题库已就绪（完整明文仅驻留独立 Worker）');
                        setBankPercent(100);setBankProgressIndeterminate(false);

                        // 离线副本有效时先进入题库，再以轻量请求静默续期；网络失败不影响当前练习。
                        if(usedOffline){
                            const isCurrentWorker=()=>!cancelled&&selectedSubjectRef.current===selectedSubject&&privateBankWorkerRef.current===worker;
                            void (async()=>{
                                try{
                                    const device=await worker.getOfflineDeviceInfo(currentUser?.id);
                                    if(!isCurrentWorker())return;
                                    const result=await api.refreshPrivateBankOfflineLease(subject.bankId,device);
                                    if(!isCurrentWorker())return;
                                    const refreshed=await worker.refreshOfflineLease({
                                        userId:currentUser?.id,
                                        version:result.version,
                                        offlineLease:result.offlineLease
                                    });
                                    if(!isCurrentWorker())return;
                                    if(refreshed.versionChanged){
                                        await worker.clearOffline(currentUser?.id).catch(()=>{});
                                        if(!isCurrentWorker())return;
                                        setPrivateBankAccessMode({
                                            mode:'offline',offlineReady:false,expiresAt:offlineLeaseExpiresAt,
                                            versionChanged:true,checking:false
                                        });
                                        setBankProgress('题库已有新版本，当前练习不受影响；下次进入需联网更新');
                                    }else if(refreshed.offlineReady){
                                        setPrivateBankAccessMode({mode:'online',offlineReady:true,expiresAt:refreshed.expiresAt});
                                        setBankProgress('私有题库已就绪（在线授权已在后台续期）');
                                    }else{
                                        setPrivateBankAccessMode(previous=>previous?.mode==='offline'?{...previous,checking:false}:previous);
                                    }
                                }catch(error){
                                    const status=Number(error?.status)||0;
                                    if(status===403||status===404){
                                        await worker.clearOffline(currentUser?.id).catch(()=>{});
                                        if(!isCurrentWorker())return;
                                        setPrivateBankAccessMode({
                                            mode:'offline',offlineReady:false,expiresAt:offlineLeaseExpiresAt,
                                            serverAccessRevoked:true,checking:false
                                        });
                                        setBankProgress('当前练习继续可用 · 服务器授权已失效，下次进入需重新联网授权');
                                        return;
                                    }
                                    if(!isCurrentWorker())return;
                                    setPrivateBankAccessMode(previous=>previous?.mode==='offline'?{...previous,checking:false}:previous);
                                    console.warn('私有题库后台授权检查失败，继续使用本机有效离线授权',error?.message||error);
                                }
                            })();
                        }
                    }catch(error){
                        worker?.dispose();if(privateBankWorkerRef.current===worker)privateBankWorkerRef.current=null;
                        if(cancelled)return;
                        setPrivateBankProvider(null);setPrivateBankSummary(null);setPrivateBankAccessMode(null);setBankStatus('error');
                        setErrorMsg('私有题库加载失败：'+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'innovation') {
                    try {
                        const hasCurrentCache=Number(cachedVer)===BANK_CACHE_VERSION&&isInnovationBank(stripSupplementRows(cachedBank))&&completeSupplements(cachedBank,subject);
                        let parsed=cachedBank;
                        if(!hasCurrentCache){
                            setBankStep(12,'正在下载并解析创新创业题库文件…');
                            const base=await loadInnovationBank({cache:'no-cache',signal:downloads.signal});
                            if (cancelled) return;
                            setBankStep(76,'正在合并增量题目与记忆关键词…');
                            parsed=await loadBankSupplements(base,subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                            if (cancelled) return;
                        }
                        setAllQuestionBank(parsed);
                        if(!hasCurrentCache){
                            setBankStep(94,'正在保存题库到本地缓存…');
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                        }
                        setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                    } catch (error) {
                        if (cancelled) return;
                        setBankStatus('error');setErrorMsg('创新创业题库加载失败: '+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                const relicsRows = subject.id === RELICS_SUBJECT_ID && cachedBank ? stripSupplementRows(cachedBank)?.[1] : null;
                if (cachedBank && completeSupplements(cachedBank,subject) && (subject.id !== RELICS_SUBJECT_ID || (Array.isArray(relicsRows) && relicsRows.length===255 && relicsRows.every(q=>Array.isArray(q.memoryKeywords)&&q.memoryKeywords.length>0)))) {
                    if (isValidBank(cachedBank)) {
                        setAllQuestionBank(cachedBank);
                        setBankStatus('ready');
                        setBankProgress('题库已就绪');
                        setBankPercent(100);
                        return;
                    } else {
                        const repaired = tryRepairBank(cachedBank);
                        if (repaired && isValidBank(repaired)) {
                            setAllQuestionBank(repaired);
                            setBankStatus('ready');
                            await safeSet(cacheKey, repaired);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankProgress('题库已就绪');
                            setBankPercent(100);
                            return;
                        }
                    }
                }
                if (subject.communityBank || subject.smartAcademySlug || subject.courseQuizBank || subject.microfilmBank) {
                    try {
                        const rawJson=await fetchBankJson('/'+subject.file+'?revision='+BANK_CACHE_VERSION,'题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目、章节与记忆关键词…');
                        const parsed=await loadBankSupplements((subject.communityBank?parseCommunityBank:subject.microfilmBank?parseMicrofilmBank:subject.courseQuizBank?parseCourseQuizBank:parseSmartAcademyBank)(rawJson,subject),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if(!Object.values(parsed).flat().length)throw new Error('解析结果为空');
                        setBankStep(94,'正在保存题库到本地缓存…');
                        setAllQuestionBank(parsed);
                        await safeSet(cacheKey,parsed);
                        if (cancelled) return;
                        await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                        if (cancelled) return;
                        setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                    } catch(error) {
                        if (cancelled) return;
                        setBankStatus('error');setErrorMsg('题库加载失败: '+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'maogai') {
                    try {
                        const rawJson=await fetchBankJson('/maogai_full.json?revision='+BANK_CACHE_VERSION,'毛概题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseMaogaiJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('毛概题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("毛概题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'hgdmy-maogai') {
                    try {
                        const rawJson=await fetchBankJson('/hgdmy-maogai.json?revision='+BANK_CACHE_VERSION,'马院毛概题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseHgdmyMaogaiJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('马院毛概题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("马院毛概题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === 'english-culture') {
                    try {
                        const rawJson=await fetchBankJson('/english-culture.json?revision='+BANK_CACHE_VERSION,'英语国家社会与文化题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseEnglishCultureJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('英语国家社会与文化题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("英语国家社会与文化题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                if (subject.id === RELICS_SUBJECT_ID) {
                    try {
                        const rawJson=await fetchBankJson('/cultural-relics.json?revision='+BANK_CACHE_VERSION,'文物精品与中华文明题库');
                        if (cancelled) return;
                        setBankStep(72,'正在整理题目与记忆关键词…');
                        const parsed=await loadBankSupplements(parseCulturalRelicsJson(rawJson),subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                        if (cancelled) return;
                        if (Object.keys(parsed).length > 0) {
                            setBankStep(94,'正在保存题库到本地缓存…');
                            setAllQuestionBank(parsed);
                            await safeSet(cacheKey, parsed);
                            if (cancelled) return;
                            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                            if (cancelled) return;
                            setBankStatus('ready');setBankProgress('题库已就绪');setBankPercent(100);setBankProgressIndeterminate(false);
                        } else {
                            throw new Error('解析结果为空');
                        }
                    } catch (error) {
                        if (cancelled) return;
                        console.warn('文物精品与中华文明题库加载失败', error);
                        setBankStatus('error');
                        setErrorMsg("文物精品与中华文明题库加载失败: " + error.message);
                        setBankPercent(0);setBankProgressIndeterminate(false);
                    }
                    return;
                }
                const lectures = (subject.lectures || LECTURES).filter(l=>l.file);
                const total = lectures.length;
                const newBank = {};
                let loaded = 0;
                setBankPercent(0);
                setBankProgressIndeterminate(false);
                const loadPromises = lectures.map(async (lecture) => {
                    try {
                        const data = await fetchLectureArrayBuffer(lecture);
                        if (cancelled) return;
                        const rawData = await safeParseXLSX(data);
                        if (cancelled) return;
                        let parsed = [];
                        if (lecture.id === 99) {
                            parsed = parseOldFormatData(rawData, lecture.id, lecture.name);
                        } else {
                            parsed = parseExcelData(rawData, lecture.id, lecture.name);
                        }
                        if (parsed.length > 0) {
                            newBank[lecture.id] = parsed;
                        }
                    } catch (error) {
                        console.warn(`Load failed: ${lecture.file}`, error);
                    } finally {
                        loaded++;
                        if (!cancelled) {
                            setBankPercent(Math.round((loaded / Math.max(total,1)) * 78));
                            setBankProgress(`正在读取章节文件 (${loaded}/${total})…`);
                        }
                    }
                });
                setBankProgress(`正在读取章节文件 (0/${total})…`);
                await Promise.all(loadPromises);
                if (cancelled) return;
                if (Object.keys(newBank).length > 0) {
                    setBankStep(84,'章节文件已读取，正在合并增量题目与记忆关键词…');
                    const combined=await loadBankSupplements(newBank,subject,BANK_CACHE_VERSION,'no-cache',downloads.signal);
                    if (cancelled) return;
                    setBankStep(95,'正在保存题库到本地缓存…');
                    setAllQuestionBank(combined);
                    await safeSet(cacheKey, combined);
                    if (cancelled) return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if (cancelled) return;
                    setBankStatus('ready');
                    setBankProgress('题库已就绪');
                    setBankPercent(100);
                    setBankProgressIndeterminate(false);
                } else {
                    setBankStatus('error');
                    setErrorMsg("无法加载任何题库，请检查网络连接");
                    setBankPercent(0);
                    setBankProgressIndeterminate(false);
                }
            } catch (error) {
                if (cancelled) return;
                setBankStatus('error');
                setErrorMsg("题库初始化失败: " + error.message);
                setBankPercent(0);
                setBankProgressIndeterminate(false);
            }
        };
        loadBankData();
        return ()=>{cancelled=true;downloads.abort();};
    }, [selectedSubject, currentUser?.id, trialSubject]);
    // 消息提示清除
    useEffect(() => {
        if (syncMsg) {
            const timer = setTimeout(() => {
                setSyncMsg("");
                setSyncStatus(null);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [syncMsg]);
    const refreshBankFromServer = async () => {
        if (!selectedSubject) return;
        const requestedSubjectId=selectedSubject;
        const subject = getSubjectById(allSubjects, selectedSubject);
        if (!subject || (subject.privateBank && !currentUser?.id)) return;
        const cacheKey = subject.privateBank ? null : getBankCacheKey(selectedSubject);
        const cacheVerKey = subject.privateBank ? null : getBankCacheVersionKey(selectedSubject);
        if (subject.isCustom) return; // 自定义学科纯离线，不需要强制从网络更新
        setBankStatus('loading');
        setBankProgress('正在强制更新题库文件…');
        setBankPercent(0);
        setBankProgressIndeterminate(true);
        if(subject.privateBank){
            let nextWorker=null;
            try{
                nextWorker=createPrivateBankWorker(subject.bankId);
                const session=await nextWorker.createReadSession(currentUser?.id);
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                const response=await api.getPrivateBankSession(subject.bankId,{
                    sessionId:session.sessionId,
                    clientPublicKey:session.clientPublicKey,
                    ...(session.deviceId?{deviceId:session.deviceId}:{})
                });
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                setBankPercent(76);setBankProgress('正在独立 Worker 中重新解密完整题库…');setBankProgressIndeterminate(true);
                const summary=await nextWorker.load(response);
                const offlineStatus=await nextWorker.getOfflineStatus();
                if(selectedSubjectRef.current!==requestedSubjectId){nextWorker.dispose();return;}
                if(!summary?.questionCount)throw new Error('题库内容为空');
                const previous=privateBankWorkerRef.current;
                privateBankWorkerRef.current=nextWorker;setPrivateBankProvider(nextWorker);setPrivateBankSummary(summary);setAllQuestionBank({});
                if(previous&&previous!==nextWorker)previous.dispose();
                addPrivateSubject({...response.bank,lectures:summary.chapters.map(ch=>({id:ch.id,name:ch.name}))});
                setBankStatus('ready');setPrivateBankAccessMode({mode:'online',offlineReady:Boolean(offlineStatus?.offlineReady),expiresAt:offlineStatus?.expiresAt});setBankProgress('私有题库已更新（完整明文仅驻留独立 Worker）');setBankPercent(100);setBankProgressIndeterminate(false);
            }catch(error){
                nextWorker?.dispose();
                if(selectedSubjectRef.current!==requestedSubjectId)return;
                setBankStatus('error');setErrorMsg('私有题库更新失败：'+error.message);setBankPercent(0);setBankProgressIndeterminate(false);
            }
            return;
        }
        setBankPercent(0);
        setBankProgressIndeterminate(true);
        const isStale=()=>selectedSubjectRef.current!==requestedSubjectId;
        if (subject.id === 'innovation') {
            try {
                const parsed = await loadBankSupplements(await loadInnovationBank({cache:'reload'}),subject,BANK_CACHE_VERSION,'reload');
                if(isStale())return;
                setAllQuestionBank(parsed);
                await safeSet(cacheKey,parsed);
                if(isStale())return;
                await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                if(isStale())return;
                setBankStatus('ready');setBankProgress('题库已更新');setBankPercent(100);
            } catch(error) {
                if(isStale())return;
                setBankStatus('error');setErrorMsg('创新创业题库更新失败: '+error.message);setBankPercent(0);
            }
            return;
        }
        if (subject.communityBank || subject.smartAcademySlug || subject.courseQuizBank || subject.microfilmBank) {
            try {
                const res=await fetch('/'+subject.file+'?revision='+BANK_CACHE_VERSION,{cache:'reload'});
                if(isStale())return;
                if(!res.ok)throw new Error(`HTTP ${res.status}`);
                const parsed=await loadBankSupplements((subject.communityBank?parseCommunityBank:subject.microfilmBank?parseMicrofilmBank:subject.courseQuizBank?parseCourseQuizBank:parseSmartAcademyBank)(await res.json(),subject),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if(!Object.values(parsed).flat().length)throw new Error('解析结果为空');
                setAllQuestionBank(parsed);
                await safeSet(cacheKey,parsed);
                if(isStale())return;
                await safeSet(cacheVerKey,BANK_CACHE_VERSION);
                if(isStale())return;
                setBankStatus('ready');setBankProgress('题库已更新');setBankPercent(100);
            } catch(error) {
                if(isStale())return;
                setBankStatus('error');setErrorMsg('题库更新失败: '+error.message);setBankPercent(0);
            }
            return;
        }
        if (subject.id === 'maogai') {
            try {
                const url = '/maogai_full.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseMaogaiJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('毛概题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("毛概题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === 'hgdmy-maogai') {
            try {
                const url = '/hgdmy-maogai.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseHgdmyMaogaiJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('马院毛概题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("马院毛概题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === 'english-culture') {
            try {
                const url = '/english-culture.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseEnglishCultureJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
            } catch (error) {
                if(isStale())return;
                console.warn('英语国家社会与文化题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("英语国家社会与文化题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        if (subject.id === RELICS_SUBJECT_ID) {
            try {
                const url = '/cultural-relics.json?revision='+BANK_CACHE_VERSION;
                const res = await fetch(url);
                if(isStale())return;
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const rawJson = await res.json();
                if(isStale())return;
                const parsed = await loadBankSupplements(parseCulturalRelicsJson(rawJson),subject,BANK_CACHE_VERSION);
                if(isStale())return;
                if (Object.keys(parsed).length > 0) {
                    setAllQuestionBank(parsed);
                    setBankStatus('ready');
                    await safeSet(cacheKey, parsed);
                    if(isStale())return;
                    await safeSet(cacheVerKey, BANK_CACHE_VERSION);
                    if(isStale())return;
                    setBankProgress('题库已更新');
                    setBankPercent(100);
                    return;
                }
                throw new Error('解析结果为空');
            } catch (error) {
                if(isStale())return;
                console.warn('文物精品与中华文明题库强制更新失败', error);
                setBankStatus('error');
                setErrorMsg("文物精品与中华文明题库强制更新失败: " + error.message);
                setBankPercent(0);
                return;
            }
        }
        const lectures = (subject.lectures || LECTURES).filter(l=>l.file);
        const total = lectures.length;
        const newBank = {};
        let loaded = 0;
        const loadPromises = lectures.map(async (lecture) => {
            try {
                const data = await fetchLectureArrayBuffer(lecture);
                if(isStale())return;
                const rawData = await safeParseXLSX(data);
                if(isStale())return;
                let parsed = [];
                if (lecture.id === 99) {
                    parsed = parseOldFormatData(rawData, lecture.id, lecture.name);
                } else {
                    parsed = parseExcelData(rawData, lecture.id, lecture.name);
                }
                if (parsed.length > 0) {
                    newBank[lecture.id] = parsed;
                }
            } catch (error) {
                console.warn(`Load failed: ${lecture.file}`, error);
            } finally {
                loaded++;
                if(!isStale()){
                    setBankPercent(Math.round((loaded / total) * 100));
                    setBankProgress(`正在更新题库 (${loaded}/${total})...`);
                }
            }
        });
        setBankProgress(`正在更新题库 (0/${total})...`);
        await Promise.all(loadPromises);
        if(isStale())return;
        if (Object.keys(newBank).length > 0) {
            const combined=await loadBankSupplements(newBank,subject,BANK_CACHE_VERSION);
            if(isStale())return;
            setAllQuestionBank(combined);
            setBankStatus('ready');
            await safeSet(cacheKey, combined);
            if(isStale())return;
            await safeSet(cacheVerKey, BANK_CACHE_VERSION);
            if(isStale())return;
            setBankProgress('题库已更新');
            setBankPercent(100);
        } else {
            setBankStatus('error');
            setErrorMsg('强制更新失败：所有来源均不可用');
            setBankPercent(0);
        }
    };
    const forceUpdateBank = async () => {
        await refreshBankFromServer();
    };
    // ✅ 改动：手动同步 (适配 Cloudflare 后端 secureSync)
    const handleManualSync=async(silent=false)=>{
        if(!currentUser?.privacy?.cloudSync||!journalReady)return;
        if(!silent&&!window.confirm('双向同步全部内置题库的答题状态及最近500条历史记录。自定义题库仍仅保留本地。是否继续？'))return;
        const res=await performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:false,manual:true});
        if(!silent)alert(res?.success?'同步完成：本地与云端已合并；剩余待上传记录将继续同步。':'同步失败，本地记录仍保留。请确认后端已更新并重试。');
    };
    const handleManualRestore=handleManualSync;
    /**
     * 【新增】本地刷题记录导出为 JSON 文件
     */
    const handleExportProgress = async () => {
        try {
            const action = await openSubjectSelectorModal({
                title: '导出类型',
                description: '请选择要导出的内容',
                allowMulti: false,
                options: [
                    {value: 'progress', label: '答题状态'},
                    {value: 'raw_bank', label: '原始题库'},
                    {value: 'bundle', label: '题库+答题状态（一体包）'}
                ],
                defaultValues: ['progress']
            });
            if (!action || !action.length) return;
            const exportType = action[0];
            const chosenSubjects = await openSubjectSelectorModal({
                title: '选择题库',
                description: '支持单选/多选；手机端可滚动勾选',
                allowMulti: true,
                options: allSubjects.map(s => ({value: s.id, label: s.name})),
                defaultValues: selectedSubject ? [selectedSubject] : allSubjects.map(s => s.id)
            });
            if (!chosenSubjects || !chosenSubjects.length) {
                alert("请至少选择一个题库。");
                return;
            }
            const selectedSubjectList=allSubjects.filter(s=>chosenSubjects.includes(s.id));
            const subjectList=selectedSubjectList.filter(s=>!s.privateBank);
            const excludedPrivateBankCount=selectedSubjectList.length-subjectList.length;
            const isAll = chosenSubjects.length === allSubjects.length;
            const scopeSnapshot = {
                brushed: [],
                memorized: [],
                mastered: [],
                wrong: [],
                favorite: [],
                history: []
            };
            chosenSubjects.forEach(subId => {
                const one = getProgressSnapshot(subId);
                scopeSnapshot.brushed.push(...one.brushed);
                scopeSnapshot.memorized.push(...one.memorized);
                scopeSnapshot.mastered.push(...one.mastered);
                scopeSnapshot.wrong.push(...one.wrong);
                scopeSnapshot.favorite.push(...one.favorite);
                scopeSnapshot.history.push(...one.history);
            });
            if (exportType === 'progress') {
                const data = {
                    header: {
                        appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                        version: CURRENT_APP_VERSION,
                        exportDate: new Date().toISOString(),
                        userId: currentUser?.id || 'guest',
                        exportType: 'progress',
                        scopeSubjectIds: chosenSubjects,
                        scopeMode: isAll ? 'all' : 'partial'
                    },
                    payload: {
                        brushedIds: Array.from(new Set(scopeSnapshot.brushed)),
                        memorizedIds: Array.from(new Set(scopeSnapshot.memorized)),
                        masteredIds: Array.from(new Set(scopeSnapshot.mastered)),
                        wrongIds: Array.from(new Set(scopeSnapshot.wrong)),
                        favoriteIds: Array.from(new Set(scopeSnapshot.favorite)),
                        history: dedupeAndSortHistory(scopeSnapshot.history.map(sanitizePrivateHistoryEntry))
                    }
                };
                const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `HFUT_Quiz_CF_Progress_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setSyncStatus('success');
                setSyncMsg("导出成功");
                return;
            }
            const banks = {};
            for (const sub of subjectList) {
                const key = getBankCacheKey(sub.id);
                const cached = await safeGet(key, null);
                if (cached && Object.keys(cached).length > 0) {
                    banks[sub.id] = cached;
                } else if (sub.id === selectedSubject && allQuestionBank && Object.keys(allQuestionBank).length > 0) {
                    banks[sub.id] = allQuestionBank;
                }
            }
            if (!Object.keys(banks).length) {
                throw new Error(excludedPrivateBankCount?'私有题库由服务器加密管理，不包含在通用题库导出中；请先选择公开或自定义题库。':'未找到可导出的题库缓存，请先进入对应题库页面完成加载。');
            }
            if (exportType === 'bundle') {
                const bundleData = {
                    header: {
                        appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                        version: CURRENT_APP_VERSION,
                        exportDate: new Date().toISOString(),
                        userId: currentUser?.id || 'guest',
                        exportType: 'bundle',
                        scopeSubjectIds: subjectList.map(s=>s.id),
                        excludedPrivateBankCount,
                        scopeMode: isAll && excludedPrivateBankCount===0 ? 'all' : 'partial'
                    },
                    subjects: subjectList.map(s => ({
                        id: s.id,
                        name: s.name,
                        isCustom: !!s.isCustom,
                        shortName: s.shortName || '',
                        icon: s.icon || '',
                        lectures: s.lectures || []
                    })),
                    banks,
                    payload: {
                        brushedIds: Array.from(new Set(scopeSnapshot.brushed)),
                        memorizedIds: Array.from(new Set(scopeSnapshot.memorized)),
                        masteredIds: Array.from(new Set(scopeSnapshot.mastered)),
                        wrongIds: Array.from(new Set(scopeSnapshot.wrong)),
                        favoriteIds: Array.from(new Set(scopeSnapshot.favorite)),
                        history: dedupeAndSortHistory(scopeSnapshot.history)
                    }
                };
                const blob = new Blob([JSON.stringify(bundleData, null, 2)], {type: 'application/json'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `HFUT_Quiz_CF_Bundle_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setSyncStatus('success');
                setSyncMsg("导出成功");
                return;
            }
            const rawData = {
                header: {
                    appName: "HFUT Innovation & Entrepreneurship Question Bank (CF)",
                    version: CURRENT_APP_VERSION,
                    exportDate: new Date().toISOString(),
                    userId: currentUser?.id || 'guest',
                    exportType: 'raw_bank',
                    scopeSubjectIds: chosenSubjects,
                    scopeMode: isAll ? 'all' : 'partial'
                },
                subjects: subjectList.map(s => ({
                    id: s.id,
                    name: s.name,
                    isCustom: !!s.isCustom,
                    shortName: s.shortName || '',
                    icon: s.icon || ''
                })),
                banks
            };
            const blob = new Blob([JSON.stringify(rawData, null, 2)], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `HFUT_Quiz_CF_RawBank_${isAll ? 'all' : chosenSubjects.join('_')}_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setSyncStatus('success');
            setSyncMsg("导出成功");

        } catch (err) {
            console.error('Export failed', err);
            setSyncStatus('error');
            setSyncMsg("导出失败");
        }
    };
    /**
     * 【新增】从 JSON 文件恢复本地刷题记录
     */
    const handleImportProgress = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                const exportType = data?.header?.exportType || (data?.banks ? 'raw_bank' : 'progress');
                const fileScopeIds = Array.isArray(data?.header?.scopeSubjectIds)
                    ? data.header.scopeSubjectIds
                    : (data?.header?.scopeSubjectId ? [data.header.scopeSubjectId] : []);
                const subjectMetaMap = new Map();
                (Array.isArray(data?.subjects) ? data.subjects : []).forEach(s => {
                    if (s && s.id) subjectMetaMap.set(s.id, s);
                });
                const idsFromBanks = data?.banks && typeof data.banks === 'object' ? Object.keys(data.banks) : [];
                const idsFromPayload = (() => {
                    const p = data?.payload || data?.progress || {};
                    const allIds = [
                        ...(Array.isArray(p.brushedIds) ? p.brushedIds : []),
                        ...(Array.isArray(p.memorizedIds) ? p.memorizedIds : []),
                        ...(Array.isArray(p.masteredIds) ? p.masteredIds : []),
                        ...(Array.isArray(p.wrongIds) ? p.wrongIds : []),
                        ...(Array.isArray(p.favoriteIds) ? p.favoriteIds : []),
                        ...((Array.isArray(p.history) ? p.history : []).map(h => h?.questionId).filter(Boolean))
                    ];
                    return Array.from(new Set(allIds.map(id => getQuestionSubjectId(id)).filter(Boolean)));
                })();
                const importScopeIds = Array.from(new Set([
                    ...fileScopeIds,
                    ...idsFromBanks,
                    ...idsFromPayload
                ]));
                const importScopeOptions = importScopeIds.map(id => {
                    const meta = subjectMetaMap.get(id);
                    const local = allSubjects.find(s => s.id === id);
                    return {
                        value: id,
                        label: meta?.name || local?.name || id
                    };
                });
                if (!importScopeOptions.length) {
                    throw new Error("导入文件中未解析到题库范围信息。");
                }
                const chosenSubjects = await openSubjectSelectorModal({
                    title: '导入目标题库',
                    description: '支持单选/多选，只导入到你选中的题库范围',
                    allowMulti: true,
                    options: importScopeOptions,
                    defaultValues: importScopeIds
                });
                if (!chosenSubjects || !chosenSubjects.length) {
                    event.target.value = '';
                    return;
                }
                const importBanks = exportType === 'raw_bank' || exportType === 'bundle' || !!data?.banks;
                if (importBanks && data?.banks && typeof data.banks === 'object') {
                    const importedSubjects = Array.isArray(data.subjects) ? data.subjects : [];
                    const importedCustomSubs = importedSubjects
                        .filter(s => s && s.isCustom && chosenSubjects.includes(s.id))
                        .map(s => {
                            const lectures = Array.isArray(s.lectures) && s.lectures.length
                                ? s.lectures
                                : (data?.banks?.[s.id] ? Object.keys(data.banks[s.id]).map((k, i) => ({ id: Number(k) || (i + 1), name: `章节${k}` })) : []);
                            return toStorableCustomSubject({
                                id: s.id,
                                name: s.name,
                                shortName: s.shortName || s.name,
                                icon: s.icon || '📚',
                                isCustom: true,
                                lectures
                            });
                        });
                    const missingCustomFromBanks = chosenSubjects
                        .filter(id => String(id).startsWith('custom_'))
                        .filter(id => !importedCustomSubs.find(s => s.id === id))
                        .map(id => {
                            const bank = data?.banks?.[id] || {};
                            const lectures = Object.keys(bank).map((k, i) => ({ id: Number(k) || (i + 1), name: `章节${k}` }));
                            return toStorableCustomSubject({
                                id,
                                name: subjectMetaMap.get(id)?.name || id,
                                shortName: subjectMetaMap.get(id)?.shortName || subjectMetaMap.get(id)?.name || id,
                                icon: subjectMetaMap.get(id)?.icon || '📚',
                                isCustom: true,
                                lectures
                            });
                        });
                    const nextImportedCustoms = [...importedCustomSubs, ...missingCustomFromBanks];
                    if (nextImportedCustoms.length) {
                        const mergedCustom = [...customSubjects];
                        nextImportedCustoms.forEach(sub => {
                            const idx = mergedCustom.findIndex(x => x.id === sub.id);
                            if (idx >= 0) mergedCustom[idx] = sub;
                            else mergedCustom.push(sub);
                        });
                        const normalizedMergedCustom = normalizeCustomSubjects(mergedCustom);
                        setCustomSubjects(normalizedMergedCustom);
                        await safeSet('custom_subjects_list', normalizedMergedCustom);
                    }
                    for (const subId of chosenSubjects) {
                        if(String(subId).startsWith('private-'))continue;
                        if (data.banks[subId]) {
                            const restoredBank=String(subId).startsWith('custom_')?enrichCustomBank(data.banks[subId]):data.banks[subId];
                            await safeSet(getBankCacheKey(subId), restoredBank);
                            if (subId === selectedSubject) {
                                setAllQuestionBank(restoredBank);
                                setBankStatus('ready');
                            }
                        }
                    }
                }
                const hasProgress = exportType === 'progress' || exportType === 'bundle' || !!data?.payload || !!data?.progress;
                if (!hasProgress) {
                    setSyncStatus('success');
                    setSyncMsg("题库导入完成");
                    alert("题库导入完成，可直接开始刷题。");
                    event.target.value = '';
                    return;
                }
                // 允许一些宽松的格式检查
                const p = data.payload || data.progress || data;
                if (!p.brushedIds && !p.history) {
                    setSyncStatus('success');
                    setSyncMsg("题库导入完成");
                    alert("题库导入完成（该文件不包含答题状态）。");
                    event.target.value = '';
                    return;
                }
                const importedBrushed = filterProgressBySubject(Array.from(normalizeSet(p.brushedIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedMemorized = filterProgressBySubject(Array.from(normalizeSet(p.memorizedIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedMastered = filterProgressBySubject(Array.from(normalizeSet(p.masteredIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedWrong = filterProgressBySubject(Array.from(normalizeSet(p.wrongIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedFavorite = filterProgressBySubject(Array.from(normalizeSet(p.favoriteIds)), 'all')
                    .filter(id => chosenSubjects.includes(getQuestionSubjectId(id)));
                const importedHistory = dedupeAndSortHistory(filterHistoryBySubject(p.history || [], 'all')
                    .filter(h => chosenSubjects.includes(getQuestionSubjectId(h.questionId))));
                const confirmMerge = window.confirm("发现有效数据。点击'确定'将新数据与当前进度【合并】，点击'取消'则【覆盖】当前进度。");
                if (confirmMerge) {
                    setBrushedIds(prev => new Set([...prev, ...importedBrushed]));
                    setMemorizedIds(prev => new Set([...prev, ...importedMemorized]));
                    setMasteredIds(prev => new Set([...prev, ...importedMastered]));
                    setWrongIds(prev => new Set([...prev, ...importedWrong]));
                    setFavoriteIds(prev => new Set([...prev, ...importedFavorite]));
                    setHistory(prev => {
                        const combined = [...importedHistory, ...prev];
                        return dedupeAndSortHistory(combined);
                    });
                } else {
                    if (window.confirm("❗ 警告：完全覆盖将清空当前所有本地进度及历史，确定继续吗？")) {
                        if (chosenSubjects.length === allSubjects.length) {
                            setBrushedIds(new Set(importedBrushed));
                            setMemorizedIds(new Set(importedMemorized));
                            setMasteredIds(new Set(importedMastered));
                            setWrongIds(new Set(importedWrong));
                            setFavoriteIds(new Set(importedFavorite));
                            setHistory(dedupeAndSortHistory(importedHistory));
                        } else {
                            setBrushedIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedBrushed
                            ]));
                            setMemorizedIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedMemorized
                            ]));
                            setMasteredIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedMastered
                            ]));
                            setWrongIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedWrong
                            ]));
                            setFavoriteIds(prev => new Set([
                                ...filterProgressBySubject(Array.from(prev), 'all').filter(id => !chosenSubjects.includes(getQuestionSubjectId(id))),
                                ...importedFavorite
                            ]));
                            setHistory(prev => {
                                const remained = prev.filter(h => !h?.questionId || !chosenSubjects.includes(getQuestionSubjectId(h.questionId)));
                                return dedupeAndSortHistory([...remained, ...importedHistory]);
                            });
                        }
                    } else {
                        event.target.value = '';
                        return;
                    }
                }
                setSyncStatus('success');
                setSyncMsg("导入完成");
                if (importBanks) {
                    alert("导入完成：题库与答题状态均已处理，可直接使用。");
                }
            } catch (err) {
                console.error('Import failed', err);
                alert("导入失败: " + err.message);
                setSyncStatus('error');
                setSyncMsg("导入出错");
            }
        };
        reader.readAsText(file);
        // 清空 input 确保同一个文件能多次触发
        event.target.value = '';
    };
    const performReset = async () => {
        cancelSessionSaveRef.current?.();
        if(activeTrialSubject){
            try{
                const subject=activeTrialSubject.learningSubject;
                await updateLearning(trialUser,subject,()=>({events:[],cursor:0}));
                writeDraft(trialUser,subject,null);writeExclusions(trialUser,subject,null);
            }catch(error){setSyncMsg('试用学习进度重置失败，请重试');setSyncStatus('error');return;}
            const empty=writePrivateBankTrialProgress(activeTrialSubject.bankId,currentUser?.id,{...emptyPrivateBankTrialProgress(),fingerprints:trialProgress?.fingerprints||{}});
            setTrialProgress(empty);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});
            setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setCurrentIndex(0);
            setSubjectLastSession(selectedSubject,null);setShowResetModal(false);setSyncMsg('试用进度已重置');setSyncStatus('success');
            return;
        }
        setBrushedIds(new Set());
        setMemorizedIds(new Set());
        setMasteredIds(new Set());
        setCorrectStreaks({});
        setWrongIds(new Set());
        setFavoriteIds(new Set());
        setHistory([]);
        setLastSessions({});
        clearPrivatePractice(currentUser?.id);setPrivatePracticeRevision(v=>v+1);
        loadedSessionSubjectsRef.current.clear();
        mutatedSessionSubjectsRef.current.clear();
        
        // 同时物理清理 IndexedDB (localforage) 与 localStorage 的进度缓存，确保重置彻底干净
        localforage.removeItem('app_brushedIds').catch(console.warn);
        localforage.removeItem('app_memorizedIds').catch(console.warn);
        localforage.removeItem('app_masteredIds').catch(console.warn);
        localforage.removeItem('app_correctStreaks').catch(console.warn);
        localforage.removeItem('app_wrongIds').catch(console.warn);
        localforage.removeItem('app_favoriteIds').catch(console.warn);
        localforage.removeItem('app_history').catch(console.warn);
        clearAllLastSessions(allSubjects.map(s => s.id)).catch(console.error);

        localStorage.removeItem('app_brushedIds');
        localStorage.removeItem('app_memorizedIds');
        localStorage.removeItem('app_masteredIds');
        localStorage.removeItem('app_correctStreaks');
        localStorage.removeItem('app_wrongIds');
        localStorage.removeItem('app_favoriteIds');
        localStorage.removeItem('app_history');
        clearAutoMasterNoticeSeen();
        clearAutoUnmasterNoticeSeen();
        setAutoMasterNotice(null);
        
        setShowResetModal(false);
        setSyncMsg("进度已重置");
        setSyncStatus("success");
    };
    const generateAndStartQuiz = async (mode = 'quiz') => {
        if(bankStatus!=='ready')return;
        const selectedTypes=normalizeQuizQuestionTypes(quizConfig.type);
        if(!selectedTypes.length){
            alert('请至少选择一种题型');
            return;
        }
        const requestedCount=quizConfig.count==='all'
            ? Infinity
            : quizConfig.count==='custom'
                ? Number(quizConfig.customCount)
                : Number(quizConfig.count);
        if(quizConfig.count==='custom'&&(!Number.isSafeInteger(requestedCount)||requestedCount<1)){
            alert('请输入大于 0 的整数题量');
            return;
        }
        if(activePrivateBankProvider){
            try{
                const selected=await activePrivateBankProvider.selectQuiz({config:{...quizConfig,type:selectedTypes,mode},brushedIds:[...effectiveBrushedIds],memorizedIds:[...effectiveMemorizedIds],wrongIds:[...effectiveWrongIds],favoriteIds:[...effectiveFavoriteIds],masteredIds:[...effectiveMasteredIds]});
                if(!selected.length){alert('该条件下没有可用题目');return;}
                setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(selected);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode(mode);
            }catch(error){alert('私有题库生成练习失败：'+error.message);}
            return;
        }
        let sourcePool=quizConfig.lectureId===0?Object.values(allQuestionBank).flat():(allQuestionBank[quizConfig.lectureId]||[]);
        sourcePool=sourcePool.filter(q=>selectedTypes.includes(q.type));
        if(quizConfig.filter==='new'){const doneIds=mode==='memorize'?effectiveMemorizedIds:effectiveBrushedIds;sourcePool=sourcePool.filter(q=>!doneIds.has(q.id));}
        else if(quizConfig.filter==='wrong')sourcePool=sourcePool.filter(q=>effectiveWrongIds.has(q.id));
        else if(quizConfig.filter==='favorite')sourcePool=sourcePool.filter(q=>effectiveFavoriteIds.has(q.id));
        else if(quizConfig.filter==='unmastered')sourcePool=sourcePool.filter(q=>q.masteryEligible!==false&&!effectiveMasteredIds.has(q.id));
        else if(quizConfig.filter==='mastered')sourcePool=sourcePool.filter(q=>q.masteryEligible!==false&&effectiveMasteredIds.has(q.id));
        if(!sourcePool.length){alert('该条件下没有可用题目');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);const shuffled=[...sourcePool].sort(()=>0.5-Math.random());
        const limit=quizConfig.count==='all'?shuffled.length:Math.min(shuffled.length,Math.max(1,Math.floor(requestedCount)));
        const selected=shuffled.slice(0,limit);
        // 普通刷题与背题统一在抽样后聚合相似题，保持题目集合和独立作答记录不变。
        setQuestions(orderQuestionsBySimilarity(selected));setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode(mode);
    };
    const resumeLastSession = () => {
        const session = lastSession;
        if (!session) return;
        if((activeTrialSubject||session.subjectId==='cql-hanzi'||session.subjectId.startsWith('private-'))&&bankStatus!=='ready')return;
        const live=new Map(Object.values(allQuestionBank||{}).flat().map(q=>[q.id,q]));
        const resumed=session.subjectId==='cql-hanzi'?session.questions.map(q=>live.get(canonicalHanziId(q.id))||q):session.questions;
        const restoredAnswers = {...session.answerResults};
        const restoredSelections = {...session.selectedByQuestion};
        const restoredFillInputs = {...session.fillInputsByQuestion};
        // Cached answer feedback refers to old option indices. Keep global progress, but
        // never attach old correctness / selected indices to a changed question.
        if(session.subjectId==='cql-hanzi')session.questions.forEach((old,index)=>{
            const current=resumed[index];
            if(current!==old&&(JSON.stringify(current.options)!==JSON.stringify(old.options)||JSON.stringify(current.rawAnswer)!==JSON.stringify(old.rawAnswer))){
                delete restoredAnswers[current.id];delete restoredSelections[current.id];delete restoredFillInputs[current.id];
            }
        });
        const currentQ = resumed?.[session.currentIndex];
        const currentQid = currentQ?.id;
        const currentSelection = currentQid ? (restoredSelections[currentQid] || []) : [];
        const currentFillInput = currentQid ? (restoredFillInputs[currentQid] || []) : [];
        const answered = currentQid ? Object.prototype.hasOwnProperty.call(restoredAnswers, currentQid) : false;

        runTransition(() => {
            setQuestions(String(selectedSubject||session.subjectId||'').startsWith('custom_')?resumed.map(enrichCustomQuestion):resumed);
            setCurrentIndex(session.currentIndex);
            if (session.quizConfig) setQuizConfig(session.quizConfig);
            setAnswerResults(restoredAnswers);
            setSelectedByQuestion(restoredSelections);
            setFillInputsByQuestion(restoredFillInputs);
            setSelectedIndices(currentSelection);
            setFillInputs(currentFillInput);
            setIsAnswered(answered);
            setShowExplanation(answered);
            setCurrentMode(session.mode);
        });
    };
    const startMistakeNotebook = async () => {
        if(bankStatus!=='ready')return;
        if(activePrivateBankProvider){try{const rows=await activePrivateBankProvider.selectByIds([...effectiveWrongIds]);if(!rows.length){alert('暂无错题记录，继续保持！');return;}setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(rows);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('mistakes');}catch(error){alert('读取私有错题失败：'+error.message);}return;}
        const wrongQs=Object.values(allQuestionBank).flat().filter(q=>effectiveWrongIds.has(q.id));
        if(!wrongQs.length){alert('暂无错题记录，继续保持！');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);wrongQs.sort(()=>0.5-Math.random());setQuestions(wrongQs);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('mistakes');
    };
    const startFavoriteNotebook = async () => {
        if(bankStatus!=='ready')return;
        if(activePrivateBankProvider){try{const rows=await activePrivateBankProvider.selectByIds([...effectiveFavoriteIds]);if(!rows.length){alert('暂无收藏题目，做题时点击星标即可收藏！');return;}setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);setQuestions(rows);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('favorites');}catch(error){alert('读取私有收藏失败：'+error.message);}return;}
        const favQs=Object.values(allQuestionBank).flat().filter(q=>effectiveFavoriteIds.has(q.id));
        if(!favQs.length){alert('暂无收藏题目，做题时点击星标即可收藏！');return;}
        setCurrentIndex(0);setSubjectLastSession(selectedSubject,null);favQs.sort(()=>0.5-Math.random());setQuestions(favQs);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setFillInputs([]);startMode('favorites');
    };
    const performSearch = async (keyword = searchKeyword) => {
        if(bankStatus!=='ready')return;
        if(!keyword.trim()&&!searchFilters.onlyFavorites){setSearchResults([]);setShowSearchResults(false);return;}
        try{
            const results=activePrivateBankProvider?await activePrivateBankProvider.search({keyword,filters:searchFilters,brushedIds:[...effectiveBrushedIds],favoriteIds:[...effectiveFavoriteIds]}):searchQuestionBank(Object.values(allQuestionBank).flat(),keyword,searchFilters,effectiveBrushedIds,effectiveFavoriteIds);
            setSearchResults(results);setShowSearchResults(true);
        }catch(error){setSearchResults([]);setShowSearchResults(true);console.warn('题库搜索失败',error);}
    };
    // Resume only after the authorized Worker has verified the full payload.
    useEffect(()=>{
        const pending=pendingTrialResumeRef.current,provider=activePrivateBankProvider;
        if(!pending||pending.subjectId!==selectedSubject||pending.uid!==String(currentUser?.id)||bankStatus!=='ready'||!provider||!activePrivateBankSummary)return;
        let cancelled=false;
        (async()=>{
            const matched=await provider.matchTrialFingerprints(pending.fingerprints||{});
            if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
            const progress=filterTrialProgress(pending.progress,matched);
            const matchedSet=new Set(matched);
            if(matched.length){
                const trialSubject=pending.learningSubject;
                // Only load events belonging to the original verified snapshot.
                const [guest,own]=trialSubject?.startsWith('custom_trial_'+provider.bankId+'_')?await Promise.all([loadLearning(null,trialSubject),loadLearning(currentUser,trialSubject)]):[{events:[]},{events:[]}];
                const trialEvents=unionEvents(guest.events,own.events).filter(e=>e.kind==='plan'||matchedSet.has(e.questionId));
                const validated=parseBackup(JSON.stringify(makeBackup(pending.subjectId,trialEvents)),pending.subjectId,matched);
                if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
                await updateLearning(currentUser,pending.subjectId,old=>{
                    const hasPlan=old.events.some(e=>e.kind==='plan');
                    const events=validated.filter(e=>e.kind!=='plan'||!hasPlan);
                    return {...old,events:unionEvents(events,old.events)};
                });
                scheduleLearningSync(currentUser,pending.subjectId).catch(()=>{});
                if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
                setBrushedIds(prev=>new Set([...prev,...progress.brushed]));
                setWrongIds(prev=>new Set([...prev,...progress.wrong.filter(id=>!progress.mastered.includes(id))]));
                setFavoriteIds(prev=>new Set([...prev,...progress.favorites]));
                setMasteredIds(prev=>new Set([...prev,...progress.mastered.filter(id=>!nonMasteryQuestionIds.has(id))]));
                setMemorizedIds(prev=>new Set([...prev,...progress.memorized]));
                setCorrectStreaks(prev=>({...prev,...Object.fromEntries(Object.entries(progress.correctStreaks).filter(([id])=>!nonMasteryQuestionIds.has(id)))}));
                if(progress.history.length)setHistory(prev=>dedupeAndSortHistory([...progress.history,...prev]));
            }
            if(cancelled||selectedSubjectRef.current!==pending.subjectId)return;
            if(pending.mode==='search'){
                const filters=pending.filters||{lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false};
                const results=await provider.search({keyword:pending.keyword||'',filters,brushedIds:[...new Set([...brushedIds,...progress.brushed])],favoriteIds:[...new Set([...favoriteIds,...progress.favorites])]});
                if(cancelled)return;
                setSearchKeyword(pending.keyword||'');setSearchFilters(filters);setIsSearchOpen(true);setSearchResults(results);setShowSearchResults(true);
            }else if(pending.mode==='smart-learning'){
                runTransition(()=>{
                    setTrialLearningResume({subjectId:pending.subjectId,questionId:matchedSet.has(pending.questionId)?pending.questionId:null});
                    setCurrentMode('smart-learning');
                },{animateNavCenter:true});
            }else if(pending.mode==='browse'){
                runTransition(()=>setCurrentMode('browse'));
            }else if(matchedSet.has(pending.questionId)){
                const refs=activePrivateBankSummary.questions;
                const position=refs.findIndex(q=>q.id===pending.questionId);
                if(position>=0){
                    runTransition(()=>{
                        setQuestions([...refs.slice(position),...refs.slice(0,position)]);setCurrentIndex(0);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setSubjectLastSession(selectedSubject,null);setCurrentMode('quiz');
                    });
                }
            }
            pendingTrialResumeRef.current=null;
        })().catch(error=>{
            if(!cancelled){pendingTrialResumeRef.current=null;setSyncMsg('已解锁；试用记录暂未迁移，原本地记录仍保留。');console.warn('试用衔接失败',error.message);}
        });
        return()=>{cancelled=true;};
    },[selectedSubject,bankStatus,activePrivateBankProvider,currentUser?.id,activePrivateBankSummary]);
    // ✅ 提交问题结果 (推入缓冲池，攒够 40 题随 sync-all 合并上报)
    const submitQuestionResult = async (questionId,isCorrect,questionTitle,category,userAnswer='',attemptId=crypto.randomUUID())=>{
        if(!questionId||questionId.startsWith('custom_')||!api.getCurrentUser()?.privacy?.shareStats||!currentUser)return;
        const uid=currentUser.id;
        if(String(api.getCurrentUser()?.id)!==String(uid))return;
        if(isPrivateQuestionId(questionId)){
            const bankId=selectedSubject?.startsWith('private-')?selectedSubject.slice(8):null;
            const questionPrefix=bankId?'PRV-'+bankId+'-Q':'';
            if(activeTrialSubject||!bankId||!questionId.startsWith(questionPrefix)||!/^[1-9][0-9]*$/.test(questionId.slice(questionPrefix.length)))return;
            if(privateStatsBuffer.current.some(item=>item.attemptId===attemptId))return;
            const bankVersion=Number(activePrivateBankSummary?.version);
            if(!Number.isSafeInteger(bankVersion)||bankVersion<1)return;
            const attempt={bankId,version:bankVersion,attemptId,questionId,isCorrect:!!isCorrect,statsEpoch:api.getCurrentUser()?.privacy?.statsEpoch};
            privateStatsBuffer.current.push(attempt);
            try{
                const saved=await writePrivateStats(uid,[attempt]);
                if(String(api.getCurrentUser()?.id)!==String(uid))return;
                privateStatsBuffer.current=[...new Map([...saved,...privateStatsBuffer.current].map(item=>[item.attemptId,item])).values()];
            }catch(err){console.error('私有题库统计本地保存失败',err);setSyncMsg('私有题库统计待保存');}
            scheduleProgressSync();
            if(privateStatsBuffer.current.length>=BATCH_THRESHOLD)setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),0);
            return;
        }
        if(statsOwnerRef.current!==String(uid)){statsOwnerRef.current=String(uid);statsBuffer.current=[];}
        if(statsBuffer.current.some(s=>s.attemptId===attemptId))return;
        const attempt={attemptId,questionId,isCorrect:!!isCorrect,questionTitle,category,userAnswer:userAnswer==='忘记了'||/^[A-Z]{1,26}$/.test(userAnswer)?userAnswer:'Unknown',statsEpoch:api.getCurrentUser()?.privacy?.statsEpoch};
        statsBuffer.current.push(attempt);
        try{await writeStats(uid,[attempt]);}catch(err){console.error('答题统计本地保存失败',err);setSyncMsg('答题统计待保存');}
        scheduleProgressSync();
        if(statsBuffer.current.length>=BATCH_THRESHOLD)setTimeout(()=>performGlobalSync({includeProgress:true,includeStats:true,pullProgress:true,heartbeat:true}),0);
    };
    const handleLearningAttempt=async attempt=>{
        if(!attempt||selectedSubjectRef.current!==selectedSubject)return;
        const source=attempt.source==='exam-cram'?'exam-cram':'smart-learning';
        applyResultStats(attempt.questionId,attempt.personalCorrect,{countMastered:attempt.countMastered,source});
        appendHistoryEntry({
            id:attempt.attemptId,questionId:attempt.questionId,
            ...(!isPrivateQuestionId(attempt.questionId)?{questionTitle:attempt.questionTitle}:{}),
            ...hanziHistoryRevision(attempt.questionId),
            action:'answer',source,isCorrect:attempt.personalCorrect,countMastered:attempt.countMastered!==false,
            ...((activeTrialSubject||!isPrivateQuestionId(attempt.questionId))&&source==='exam-cram'?{exam:attempt.exam}:{}),
            objectiveCorrect:attempt.objective?attempt.isCorrect:undefined,
            ...(!isPrivateQuestionId(attempt.questionId)?{userAnswer:attempt.userAnswer}:{}),
            timestamp:attempt.timestamp,
            ...(!isPrivateQuestionId(attempt.questionId)&&Array.isArray(attempt.wrongOptionTexts)?{wrongOptionTexts:attempt.wrongOptionTexts}:{})
        });
        if(attempt.objective)await submitQuestionResult(attempt.questionId,attempt.isCorrect,attempt.questionTitle,attempt.category,attempt.questionType==='fill'?'Unknown':attempt.userAnswer,attempt.attemptId);
    };
    const getQuestionDetails = (questionId) => {
        for (const lectureId in allQuestionBank) {
            const questions = allQuestionBank[lectureId];
            const question = questions.find(q => q.id === questionId);
            if (question) return question;
        }
        return null;
    };
    // ✅ 改动：加载排行榜 (仅官方题库可用，带 30 分钟本地持久化缓存)
    const rankingCacheRef = useRef({});
    const sharedRankingMatchesRef = useRef({});
    const RANKING_CACHE_TTL = 30 * 60 * 1000;
    const loadWrongQuestionRanking = async (subjectId = selectedSubject, force = false) => {
        if (!subjectId || subjectId.startsWith('custom_')) {
            setWrongQuestionRanking([]);
            setRankingLoading(false);
            setRankingError('');
            return;
        }
        if(subjectId.startsWith('private-')){
            const bankId=subjectId.slice(8);
            const provider=activePrivateBankProvider?.bankId===bankId?activePrivateBankProvider:null;
            const isSharedXigaiBank=bankId===SHARED_XIGAI_PRIVATE_BANK_ID;
            if(activeTrialSubject||!provider){
                setWrongQuestionRanking([]);
                setRankingError('请先完整解锁并加载该私有题库，再查看易错榜');
                setRankingLoading(false);
                return;
            }
            setRankingLoading(true);
            setRankingError('');
            setWrongQuestionRanking([]);
            try{
                const result=await api.getPrivateBankRanking(bankId,LEADERBOARD_LIMIT);
                const rows=Array.isArray(result?.ranking)?result.ranking:[];
                const knownQuestions=activePrivateBankSummary?.bankId===bankId?activePrivateBankSummary.questions:null;
                const questionReferences=new Map((Array.isArray(knownQuestions)?knownQuestions:[]).map(question=>[question.id,question]));
                let parsed=rows
                    .filter(item=>!Array.isArray(knownQuestions)||questionReferences.has(item.questionId))
                    .map(item=>{
                        const question=questionReferences.get(item.questionId);
                        return {...item,category:question?.category||currentSubject?.name||'私有题库'};
                    });

                // 习概付费题库直接合并智慧马院免费版的同题统计，不另设第二个榜单。
                // 题目映射在私有 Worker 内完成；只有无歧义匹配成功的题目才会合并。
                if(isSharedXigaiBank&&Array.isArray(knownQuestions)){
                    try{
                        const [sharedResult,sourceQuestions]=await Promise.all([
                            api.getWrongQuestionRanking(SHARED_XIGAI_SOURCE_LIMIT,SHARED_XIGAI_SOURCE_SUBJECT_ID,force),
                            loadSharedXigaiRankingQuestions()
                        ]);
                        if(selectedSubjectRef.current!==subjectId)return;
                        const sharedRows=Array.isArray(sharedResult?.ranking)?sharedResult.ranking:[];
                        if(sharedRows.length){
                            const matchKey=bankId+':'+(Number(activePrivateBankSummary?.version)||0)+':'+BANK_CACHE_VERSION;
                            let matches=sharedRankingMatchesRef.current[matchKey];
                            if(!Array.isArray(matches)||matches.length!==sourceQuestions.length){
                                matches=await provider.matchQuestions(sourceQuestions);
                                if(selectedSubjectRef.current!==subjectId)return;
                                sharedRankingMatchesRef.current[matchKey]=matches;
                            }
                            parsed=mergePrivateAndSharedRanking({
                                privateRows:parsed,
                                sharedRows,
                                sourceQuestions,
                                matches,
                                questionReferences,
                                limit:LEADERBOARD_LIMIT
                            });
                        }
                    }catch(sharedError){
                        // 免费版共享统计暂时不可用时，仍正常展示付费题库自己的统计。
                        console.warn('智慧马院习概共享易错数据合并失败，暂时保留本题库统计:',sharedError);
                    }
                }
                if(selectedSubjectRef.current===subjectId)setWrongQuestionRanking(parsed);
            }catch(error){
                console.error('加载私有题库易错榜失败:',error);
                if(selectedSubjectRef.current===subjectId)setRankingError(error.message||'私有题库易错榜暂不可用');
            }finally{
                if(selectedSubjectRef.current===subjectId)setRankingLoading(false);
            }
            return;
        }
        if (!force) {
            const memCached = rankingCacheRef.current[subjectId];
            if (memCached && Date.now() - memCached.ts < RANKING_CACHE_TTL) {
                setWrongQuestionRanking(memCached.data);
                setRankingLoading(false);
                setRankingError('');
                return;
            }
            try {
                const raw = localStorage.getItem(`app_ranking_cache_${subjectId}`);
                if (raw) {
                    const diskCached = JSON.parse(raw);
                    if (diskCached && Date.now() - diskCached.ts < RANKING_CACHE_TTL && Array.isArray(diskCached.data)) {
                        rankingCacheRef.current[subjectId] = diskCached;
                        setWrongQuestionRanking(diskCached.data);
                        setRankingLoading(false);
                        setRankingError('');
                        return;
                    }
                }
            } catch {
                // 忽略本地排行榜缓存解析异常
            }
        }
        setWrongQuestionRanking([]);
        setRankingLoading(true);
        setRankingError('');
        try {
            const result = await api.getWrongQuestionRanking(LEADERBOARD_LIMIT, subjectId, force);
            if (result && Array.isArray(result.ranking)) {
                const parsedRanking = result.ranking
                    .filter(item => item && getQuestionSubjectId(item.questionId) === subjectId)
                    .map(item => ({
                        ...item,
                        questionId: item.questionId
                    }));
                const cacheEntry = { ts: Date.now(), data: parsedRanking };
                rankingCacheRef.current[subjectId] = cacheEntry;
                try {
                    localStorage.setItem(`app_ranking_cache_${subjectId}`, JSON.stringify(cacheEntry));
                } catch {
                    // 忽略 localStorage 异常
                }
                setWrongQuestionRanking(parsedRanking);
            }
        } catch (e) {
            console.error('加载错题排行榜失败:', e);
            setRankingError(e.message||'全站易错榜暂不可用');
        }finally{
            setRankingLoading(false);
        }
    };
    const openRankingQuestion = async (rankItem) => {
        if(selectedSubject?.startsWith('private-')){
            const provider=activePrivateBankProvider;
            if(!provider){alert('私有题库运行环境尚未就绪，请返回后重试');return;}
            try{
                const questionDetail=await provider.getQuestion(rankItem.questionId);
                if(questionDetail)setViewingRankQuestion({...questionDetail,rankInfo:rankItem});
                else alert('该题目已不在当前私有题库版本中');
            }catch(error){alert(error.message||'私有题目读取失败');}
            return;
        }
        const questionDetail = getQuestionDetails(rankItem.questionId);
        if (questionDetail) {
            setViewingRankQuestion({...questionDetail, rankInfo: rankItem});
            loadQuestionThread(questionDetail.id);
        } else {
            alert('题库中未找到该题');
        }
    };
    const openSearchQuestion = (param) => {
        let questionItem = null;
        if (typeof param === 'number') {
            if (typeof searchResults !== 'undefined' && searchResults[param]) {
                questionItem = searchResults[param];
            }
        } else {
            questionItem = param;
        }
        if (!questionItem || !questionItem.id) {
            console.error("无法打开题目：题目数据不完整或 ID 缺失", param);
            return;
        }
        const existingRankData = (typeof wrongQuestionRanking !== 'undefined' && Array.isArray(wrongQuestionRanking))
            ? wrongQuestionRanking.find(r => r.questionId === questionItem.id)
            : null;
        const safeQuestion = {
            ...questionItem,
            options: Array.isArray(questionItem.options) ? questionItem.options : [],
            rawAnswer: Array.isArray(questionItem.rawAnswer) ? questionItem.rawAnswer : [],
            explanation: questionItem.explanation || "暂无解析",
            rankInfo: existingRankData ? {
                ...existingRankData,
                rank: `榜单 #${existingRankData.rank}`
            } : {
                rank: '搜索预览',
                errorCount: '-',
                totalAttempts: '-',
                errorRate: '-',
                optionStats: {}
            }
        };
        if (typeof setViewingRankQuestion === 'function') {
            setViewingRankQuestion(safeQuestion);
        }
        // 触发数据加载（使用聚合接口 /thread/:id）
        loadQuestionThread(questionItem.id);
    };
    // --- 交互逻辑重构 (本地乐观更新) ---
    // 提交评论
    const submitComment = async (questionId) => {
        if (!currentUser || !newComment.trim()) return;
        const validation = validateContent(newComment.trim());
        if (!validation.valid) {
            alert(validation.message);
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const tempId = 'temp_' + Date.now();
        const commentPayload = {
            id: tempId,
            questionId,
            content: newComment.trim(),
            author: currentUser.username || '我',
            authorId: currentUser.id,
            createdAt: new Date().toISOString(),
            likes: 0,
            liked: false,
            isTemp: true
        };
        // 乐观更新 UI
        setQuestionThread(prev => {
            const thread = prev[questionId] || {comments: [], explanations: []};
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: [commentPayload, ...thread.comments]
                }
            };
        });
        setNewComment('');
        try {
            // 发送请求，直接用返回值原地替换 tempId，0 二次 GET
            const res = await api.postComment(questionId, commentPayload.content);
            setSyncMsg('评论发布成功');
            setSyncStatus('success');
            if (res?.comment) {
                setQuestionThread(prev => {
                    const thread = prev[questionId] || { comments: [], explanations: [] };
                    const nextThread = {
                        ...thread,
                        comments: thread.comments.map(c => (c.id === tempId ? res.comment : c))
                    };
                    setCachedThread(questionId, nextThread);
                    return { ...prev, [questionId]: nextThread };
                });
                invalidateReportBundleCache();
            } else {
                await loadQuestionThread(questionId, true);
            }
        } catch (e) {
            console.error('发布评论失败:', e);
            setSyncMsg('评论发布失败');
            setSyncStatus('error');
            // 回滚
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        comments: thread.comments.filter(c => c.id !== tempId)
                    }
                };
            });
        }
    };
    // 点赞评论
    const handleLikeComment = async (questionId, comment) => {
        if (!currentUser || !comment?.id) return;
        if (comment.authorId && comment.authorId === currentUser.id) {
            alert("不能给自己点赞哦");
            return;
        }
        // 乐观更新
        const originalLiked = comment.liked;
        const originalLikes = comment.likes;
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            const newComments = thread.comments.map(c => {
                if (c.id === comment.id) {
                    return {
                        ...c,
                        liked: !originalLiked,
                        likes: originalLiked ? Math.max(0, originalLikes - 1) : originalLikes + 1
                    };
                }
                return c;
            });
            return {...prev, [questionId]: {...thread, comments: newComments}};
        });
        try {
            const result = await api.likeComment(comment.id);
            // 使用服务器返回的准确计数校准
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                const updatedThread = {
                    ...thread,
                    comments: thread.comments.map(c =>
                        c.id === comment.id
                            ? {
                                ...c,
                                likes: typeof result?.likes === 'number' ? result.likes : c.likes,
                                liked: typeof result?.liked === 'boolean' ? result.liked : c.liked
                            }
                            : c
                    )
                };
                setCachedThread(questionId, updatedThread);
                return {
                    ...prev,
                    [questionId]: updatedThread
                };
            });
        } catch (e) {
            console.error('点赞操作失败', e);
            // 回滚
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        comments: thread.comments.map(c =>
                            c.id === comment.id ? {...c, likes: originalLikes, liked: originalLiked} : c
                        )
                    }
                };
            });
        }
    };
    // 删除评论
    const handleDeleteComment = async (questionId, comment) => {
        if (!currentUser || !comment?.id || comment.authorId !== currentUser.id) return;
        if (!window.confirm('确定删除这条评论吗？')) return;
        const prevComments = questionThread[questionId]?.comments || [];
        // 乐观更新：直接移除
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: thread.comments.filter(c => c.id !== comment.id)
                }
            };
        });
        setEditingCommentId(null);
        setEditingCommentContent('');
        try {
            await api.request(`/comments/${comment.id}`, 'DELETE');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
        } catch (e) {
            console.error('删除评论失败', e);
            alert("删除失败，请重试");
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, comments: prevComments } };
            });
        }
    };
    const handleStartEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditingCommentContent(comment.content);
    };
    // 更新评论
    const handleUpdateComment = async (questionId) => {
        if (!editingCommentId) return;
        const content = editingCommentContent.trim();
        if (!content) return;
        const validation = validateContent(content);
        if (!validation.valid) {
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const prevComments = questionThread[questionId]?.comments || [];
        // 乐观更新
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    comments: thread.comments.map(c =>
                        c.id === editingCommentId ? {...c, content: content} : c
                    )
                }
            };
        });
        const originalId = editingCommentId;
        setEditingCommentId(null);
        setEditingCommentContent('');
        try {
            await api.request(`/comments/${originalId}`, 'PUT', {content});
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
            setSyncStatus('success');
            setSyncMsg('评论已更新');
        } catch (e) {
            console.error('更新评论失败', e);
            setSyncStatus('error');
            setSyncMsg('更新失败');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, comments: prevComments } };
            });
        }
    };
    // 解析点赞
    const handleLikeExplanation = async (questionId, explanation) => {
        if (!currentUser || !explanation?.id) return;
        if (explanation.authorId && explanation.authorId === currentUser.id) return;
        const prevExplanations = questionThread[questionId]?.explanations || [];
        const originalVotes = explanation.votes || 0;
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            const newExps = thread.explanations.map(e => {
                if (e.id === explanation.id) {
                    const isLiked = !!e.liked;
                    return {
                        ...e,
                        liked: !isLiked,
                        votes: isLiked ? Math.max(0, originalVotes - 1) : originalVotes + 1
                    };
                }
                return e;
            });
            return {...prev, [questionId]: {...thread, explanations: newExps}};
        });
        try {
            const result = await api.voteExplanation(explanation.id);
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                const updatedThread = {
                    ...thread,
                    explanations: thread.explanations.map(e =>
                        e.id === explanation.id
                            ? {
                                ...e,
                                votes: typeof result?.votes === 'number' ? result.votes : e.votes,
                                liked: typeof result?.liked === 'boolean' ? result.liked : e.liked
                            }
                            : e
                    )
                };
                setCachedThread(questionId, updatedThread);
                return {
                    ...prev,
                    [questionId]: updatedThread
                };
            });
        } catch (e) {
            console.error('解析点赞失败', e);
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, explanations: prevExplanations } };
            });
        }
    };
    // 提交解析
    const submitUserExplanation = async (questionId) => {
        if (!currentUser || !newExplanation.trim()) return;
        const validation = validateContent(newExplanation.trim());
        if (!validation.valid) {
            alert(validation.message);
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const tempId = 'temp_exp_' + Date.now();
        const expPayload = {
            id: tempId,
            questionId,
            content: newExplanation.trim(),
            author: currentUser.username || '我',
            authorId: currentUser.id,
            createdAt: new Date().toISOString(),
            votes: 0,
            liked: false
        };
        setQuestionThread(prev => {
            const thread = prev[questionId] || {comments: [], explanations: []};
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    explanations: [expPayload, ...thread.explanations]
                }
            };
        });
        setNewExplanation('');
        setShowExplanationForm(false);
        try {
            const res = await api.postExplanation(questionId, expPayload.content);
            setSyncMsg('解析提交成功');
            setSyncStatus('success');
            if (res?.explanation) {
                setQuestionThread(prev => {
                    const thread = prev[questionId] || { comments: [], explanations: [] };
                    const nextThread = {
                        ...thread,
                        explanations: thread.explanations.map(e => (e.id === tempId ? res.explanation : e))
                    };
                    setCachedThread(questionId, nextThread);
                    return { ...prev, [questionId]: nextThread };
                });
                invalidateReportBundleCache();
            } else {
                await loadQuestionThread(questionId, true);
            }
        } catch (e) {
            console.error('提交解析失败:', e);
            alert("提交解析失败: " + (e.message || "未知错误"));
            setSyncMsg('解析提交失败');
            setSyncStatus('error');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return {
                    ...prev,
                    [questionId]: {
                        ...thread,
                        explanations: thread.explanations.filter(item => item.id !== tempId)
                    }
                };
            });
        }
    };
    const handleUpdateExplanation = async (questionId) => {
        if (!editingExplanationId) return;
        const content = editingExplanationContent.trim();
        if (!content) return;
        const validation = validateContent(content);
        if (!validation.valid) {
            setSyncMsg(validation.message);
            setSyncStatus('error');
            return;
        }
        const prevExplanations = questionThread[questionId]?.explanations || [];
        setQuestionThread(prev => {
            const thread = prev[questionId];
            if (!thread) return prev;
            return {
                ...prev,
                [questionId]: {
                    ...thread,
                    explanations: thread.explanations.map(e =>
                        e.id === editingExplanationId ? {...e, content: content} : e
                    )
                }
            };
        });
        const originalId = editingExplanationId;
        setEditingExplanationId(null);
        setEditingExplanationContent('');
        try {
            await api.request(`/explanations/${originalId}`, 'PUT', {content});
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (thread) setCachedThread(questionId, thread);
                return prev;
            });
            invalidateReportBundleCache();
            setSyncStatus('success');
            setSyncMsg('解析已更新');
        } catch (e) {
            console.error('更新解析失败:', e);
            setSyncStatus('error');
            setSyncMsg('更新解析失败');
            setQuestionThread(prev => {
                const thread = prev[questionId];
                if (!thread) return prev;
                return { ...prev, [questionId]: { ...thread, explanations: prevExplanations } };
            });
        }
    };
    const renderUserExplanations = (questionId) => {
        // 安全引用
        const list = questionThread[questionId]?.explanations;
        if (!list || list.length === 0) return null;
        return (
            <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <BookOpen size={14}/> 用户提供的解析
                </p>
                {list.map((exp) => {
                    const isOwner = exp.authorId === currentUser?.id;
                    const isEditing = editingExplanationId === exp.id;
                    return (
                        <div key={exp.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-2">
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between items-center">
                                <span>{exp.author} · {formatDate(exp.createdAt)}</span>
                                {isOwner && !isEditing && (
                                    <button onClick={() => {
                                        setEditingExplanationId(exp.id);
                                        setEditingExplanationContent(exp.content);
                                    }} className="text-blue-600 dark:text-blue-400 text-xs">编辑</button>
                                )}
                            </div>
                            {isEditing ? (
                                <div className="space-y-2">
                                <textarea
                                    value={editingExplanationContent}
                                    onChange={(e) => setEditingExplanationContent(e.target.value)}
                                    className="w-full p-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                                    rows={4}
                                />
                                    <div className="flex gap-2 justify-end text-xs">
                                        <button onClick={() => handleUpdateExplanation(questionId)}
                                                className="px-3 py-1 bg-blue-600 text-white rounded-lg">保存
                                        </button>
                                        <button onClick={() => {
                                            setEditingExplanationId(null);
                                            setEditingExplanationContent('');
                                        }} className="px-3 py-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg">取消
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <Markdown content={exp.content}/>
                                    <div className="flex items-center gap-3 text-xs">
                                        {isOwner ? (
                                            <div className="text-amber-600 flex items-center gap-1">
                                                <ThumbsUp size={12}/> {exp.votes || 0}
                                            </div>
                                        ) : (
                                            <button onClick={() => handleLikeExplanation(questionId, exp)}
                                                    className="flex items-center gap-1 text-amber-600 hover:text-amber-700">
                                                <ThumbsUp size={12}
                                                          fill={exp.liked ? "currentColor" : "none"}/> {exp.votes || 0}
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };
    const submitLocalNote = (questionId) => {
        const content = String(newComment || '').trim();
        if (!questionId || !content) return;
        const note = {
            id: Date.now(),
            content,
            createdAt: new Date().toISOString(),
            author: '本地备注'
        };
        setCustomNotes(prev => ({
            ...prev,
            [questionId]: [note, ...(Array.isArray(prev[questionId]) ? prev[questionId] : [])]
        }));
        setNewComment('');
        setSyncStatus('success');
        setSyncMsg('备注已保存（本地）');
    };
    const quizCommitRef=useRef(null);
    const completionPendingRef=useRef(false);
    const quizScrollRef=useQuestionScrollReset(questions[currentIndex]?currentMode+':'+currentIndex+':'+questions[currentIndex].id:null);
    const [quizMobileFooter,setQuizMobileFooter]=useState(null);
    const claimQuizAnswer=(q)=>{
        if(!q||isAnswered||completionPendingRef.current||quizCommitRef.current===q.id)return false;
        quizCommitRef.current=q.id;return true;
    };
    useLayoutEffect(()=>{quizCommitRef.current=null;completionPendingRef.current=false;},[currentIndex,currentMode,questions]);
    const handleOptionClick = (idx) => {
        // 如果是背题模式，或者已经作答过了，点击无效
        if (currentMode === 'memorize' || isAnswered) return;
        const currentQ = currentQuestion;
        if (!currentQ||currentQ.type === 'fill') return;
        // 多选题逻辑：点击只是选中/取消选中，不自动提交
        if (currentQ.type === 'multiple') {
            setSelectedIndices(prev =>
                prev.includes(idx)
                    ? prev.filter(i => i !== idx)
                    : [...prev, idx]
            );
        } else {
            // 单选/判断：点击立即执行提交逻辑
            submitAnswer([idx]);
        }
    };
    const normalizeAnswerIndices = (value) => {
        if (Array.isArray(value)) {
            return value.map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
        }
        if (value instanceof Set) {
            return Array.from(value).map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
        }
        if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
            return [value];
        }
        if (typeof value === 'string') {
            const letters = value.toUpperCase().match(/[A-H]/g);
            if (letters?.length) {
                return letters.map(ch => ch.charCodeAt(0) - 65);
            }
            const nums = value.split(/[^0-9]+/).map(v => Number(v)).filter(v => Number.isInteger(v) && v >= 0);
            return nums;
        }
        return [];
    };
    const appendHistoryEntry=entry=>{
        if(activeTrialSubject){
            if(!currentSubjectQids.has(entry.questionId))return;
            const safe={
                id:String(entry.id||crypto.randomUUID()).slice(0,80),
                questionId:entry.questionId,
                action:entry.action==='memorize'?'memorize':'answer',
                ...(typeof entry.isCorrect==='boolean'?{isCorrect:entry.isCorrect}:{}),
                ...(typeof entry.source==='string'?{source:entry.source.slice(0,32)}:{}),
                ...(entry.source==='exam-cram'&&typeof entry.exam==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.exam)?{exam:entry.exam}:{}),
                ...(typeof entry.objectiveCorrect==='boolean'?{objectiveCorrect:entry.objectiveCorrect}:{}),
                timestamp:entry.timestamp||new Date().toISOString()
            };
            updateTrialProgress(prev=>prev.history?.some(item=>item.id===safe.id)?prev:{...prev,history:[safe,...(prev.history||[])].slice(0,500)});
            return;
        }
        let safeEntry=entry;
        if(isPrivateQuestionId(entry.questionId)){
            const revision=activePrivateBankSummary?.questions?.find(question=>question.id===entry.questionId)?.answerChangedAtVersion;
            if(Number.isSafeInteger(Number(revision))&&Number(revision)>0)safeEntry={...safeEntry,answerRevisionVersion:Number(revision)};
            if(entry.action==='answer'&&typeof safeEntry.countMastered!=='boolean')safeEntry={...safeEntry,countMastered:true};
        }
        setHistory(prev=>prev.some(item=>item.id===safeEntry.id)?prev:[safeEntry,...prev]);
    };
    const applyResultStats = (questionId, isCorrect, {countMastered = true,source='practice'} = {}) => {
        const masteryEligible = !nonMasteryQuestionIds.has(questionId);
        if (!isCorrect) wrongGuide.showOnce();
        if(activeTrialSubject){
            if(!currentSubjectQids.has(questionId))return;
            if(masteryEligible&&source!=='smart-learning'&&source!=='exam-cram')recordPractice(trialUser,activeTrialSubject.learningSubject,questionId,isCorrect,!countMastered).catch(error=>console.warn('试用智能学习记录写入失败',error));
            setAnswerResults(prev=>({...prev,[questionId]:isCorrect?'correct':'wrong'}));
            updateTrialProgress(prev=>{
                const answers={...(prev.answers||{}),[questionId]:isCorrect?'right':'wrong'};
                const wrong=new Set(prev.wrong||[]),mastered=new Set(prev.mastered||[]),correctStreaks={...(prev.correctStreaks||{})};
                if(isCorrect){
                    wrong.delete(questionId);
                    if(masteryEligible&&countMastered){
                        const nextCount=(correctStreaks[questionId]||0)+1;
                        correctStreaks[questionId]=nextCount;
                        if(nextCount>=masterThreshold)mastered.add(questionId);
                    }
                }else if(masteryEligible){
                    wrong.add(questionId);mastered.delete(questionId);delete correctStreaks[questionId];
                }else{
                    wrong.add(questionId);
                }
                return {...prev,answers,wrong:[...wrong],mastered:[...mastered],correctStreaks};
            });
            return;
        }
        // Source-conflict questions do not feed automatic memory/mastery evidence.
        if (masteryEligible && selectedSubject&&source!=='smart-learning'&&source!=='exam-cram') recordPractice(currentUser, selectedSubject, questionId, isCorrect, !countMastered)
            .catch(err => console.warn('智能学习记录写入失败，原刷题记录不受影响', err));
        setBrushedIds(prev => new Set(prev).add(questionId));
        if (isCorrect) {
            setWrongIds(prev => {
                const n = new Set(prev);
                n.delete(questionId);
                return n;
            });
            if (masteryEligible && countMastered) {
                const nextCount = (correctStreaks[questionId] || 0) + 1;
                setCorrectStreaks(prev => ({...prev, [questionId]: nextCount}));
                if (nextCount >= masterThreshold) {
                    const wasAlreadyMastered = masteredIds.has(questionId);
                    setMasteredIds(prev => new Set(prev).add(questionId));
                    if (!wasAlreadyMastered && !hasSeenAutoMasterNotice()) {
                        markAutoMasterNoticeSeen();
                        setAutoMasterNotice({ type: 'master', threshold: masterThreshold });
                    }
                }
            }
            setAnswerResults(prev => ({...prev, [questionId]: 'correct'}));
        } else {
            if (masteryEligible) {
                const wasMastered = masteredIds.has(questionId);
                setMasteredIds(prev => {
                    const n = new Set(prev);
                    n.delete(questionId);
                    return n;
                });
                if (wasMastered && !hasSeenAutoUnmasterNotice()) {
                    markAutoUnmasterNoticeSeen();
                    setAutoMasterNotice({ type: 'unmaster', threshold: masterThreshold });
                }
                setCorrectStreaks(prev => {
                    if (!prev[questionId]) return prev;
                    const next = {...prev};
                    delete next[questionId];
                    return next;
                });
            }
            setWrongIds(prev => new Set(prev).add(questionId));
            setAnswerResults(prev => ({...prev, [questionId]: 'wrong'}));
        }
    };
    // ✅ 优化版：提交答案 (移除冗余加载逻辑)
    const submitAnswer = (finalSelection = selectedIndices) => {
        const normalizedSelection = normalizeAnswerIndices(finalSelection);
        if (normalizedSelection.length === 0) return;
        const currentQ = currentQuestion;
        if(!claimQuizAnswer(currentQ))return;
        const correctSet = new Set(normalizeAnswerIndices(currentQ.rawAnswer));
        const userSet = new Set(normalizedSelection);
        const isCorrect = correctSet.size === userSet.size && [...correctSet].every(x => userSet.has(x));
        const answerText = [...normalizedSelection].sort((a,b)=>a-b).map(i=>String.fromCharCode(65+i)).join('');
        setIsAnswered(true);
        setSelectedIndices(normalizedSelection);
        setSelectedByQuestion(prev=>({...prev,[currentQ.id]:normalizedSelection}));
        setShowExplanation(true);
        applyResultStats(currentQ.id,isCorrect);
        submitQuestionResult(currentQ.id,isCorrect,currentQ.question,currentQ.category,answerText);
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQ.id,...hanziHistoryRevision(currentQ.id),
            ...(!isPrivateQuestionId(currentQ.id)?{questionTitle:currentQ.question}:{}),
            action:'answer',isCorrect,
            ...(!isPrivateQuestionId(currentQ.id)?{userAnswer:answerText}:{}),
            ...(!isPrivateQuestionId(currentQ.id)&&!isCorrect&&['single','multiple'].includes(currentQ.type)?{wrongOptionTexts:wrongSelectionTexts(currentQ,normalizedSelection)}:{}),
            timestamp:new Date().toISOString()
        });
    };
    const submitFillAnswer = ({usedHint = false} = {}) => {
        if (isAnswered) return;
        const currentQ = currentQuestion;
        if (!currentQ) return;
        const blanks = parseFillAnswer(currentQ.options?.[0], currentQ.question);
        const inputs = blanks.map((_,i)=>String(fillInputs[i]||'').trim());
        if(inputs.every(v=>!v)||!claimQuizAnswer(currentQ))return;
        const {isCorrect}=gradeFill(inputs,blanks);
        const answerText=inputs.join('；');
        setIsAnswered(true);setFillInputs(inputs);
        setFillInputsByQuestion(prev=>({...prev,[currentQ.id]:inputs}));
        setSelectedIndices([]);setSelectedByQuestion(prev=>({...prev,[currentQ.id]:[]}));
        setShowExplanation(true);
        applyResultStats(currentQ.id,isCorrect,{countMastered:!usedHint});
        submitQuestionResult(currentQ.id,isCorrect,currentQ.question,currentQ.category,'Unknown');
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQ.id,...hanziHistoryRevision(currentQ.id),
            ...(!isPrivateQuestionId(currentQ.id)?{questionTitle:currentQ.question}:{}),
            action:'answer',isCorrect,countMastered:!usedHint,
            ...(!isPrivateQuestionId(currentQ.id)?{userAnswer:answerText.slice(0,200)}:{}),
            timestamp:new Date().toISOString()
        });
    };
    const handleMemorizeCheck = () => {
        if(completionPendingRef.current||!currentQuestion)return;
        if(activeTrialSubject){
            updateTrialProgress(prev=>({...prev,memorized:[...new Set([...(prev.memorized||[]),currentQuestion.id])]}));
        }else{
            setMemorizedIds(prev=>new Set(prev).add(currentQuestion.id));
        }
        appendHistoryEntry({
            id:crypto.randomUUID(),questionId:currentQuestion.id,...hanziHistoryRevision(currentQuestion.id),
            ...(!isPrivateQuestionId(currentQuestion.id)?{questionTitle:currentQuestion.question}:{}),
            action:'memorize',timestamp:new Date().toISOString()
        });
        nextQuestion();
    };
    const startMode = (mode) => {
        const action = () => {
            setCurrentMode(mode);
            if (mode !== currentMode) {
                setSelectedIndices([]);
                setSelectedByQuestion({});
                setFillInputsByQuestion({});
                setFillInputs([]);
                setIsAnswered(false);
                setShowExplanation(false);
            }
        };
        runTransition(action);
    };
    const changeQuestion = (idx) => {
        if(completionPendingRef.current||idx<0||idx>=questions.length)return;
        const q = questions[idx];
        const qid = q?.id;
        const restored = qid ? (selectedByQuestion[qid] || []) : [];
        const restoredFill = qid ? (fillInputsByQuestion[qid] || []) : [];
        const answered = qid ? Object.prototype.hasOwnProperty.call(answerResults, qid) : false;
        setCurrentIndex(idx);
        setSelectedIndices(restored);
        setFillInputs(restoredFill);
        setIsAnswered(answered);
        setShowExplanation(answered);
    };
    const nextQuestion = () => {
        if(completionPendingRef.current||!questions[currentIndex])return;
        if (currentIndex < questions.length - 1) changeQuestion(currentIndex + 1);
        else {
            completionPendingRef.current=true;
            cancelSessionSaveRef.current?.();
            const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
            const results=questions.map(q=>answerResults[q.id]);
            const correct=results.filter(v=>v==='correct').length;
            const wrong=results.filter(v=>v==='wrong').length;
            runTransition(() => {
                setStudyCompletion({total:questions.length,correct,wrong,memorize:currentMode==='memorize'});
                setSubjectLastSession(targetSubjectId, null);
                setQuestions([]);
                setCurrentIndex(0);
                setCurrentMode('dashboard');
            });
        }
    };
    const prevQuestion = () => {
        if (currentIndex > 0) changeQuestion(currentIndex - 1);
    };
    const exitToDashboard = () => {
        if(completionPendingRef.current)return;
        cancelSessionSaveRef.current?.();
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        const persistable = shouldPersistSession({
            mode: currentMode,
            questions,
            currentIndex,
            answerResults
        });
        const snapshot = persistable ? {
            subjectId: targetSubjectId,
            mode: currentMode,
            questions,
            currentIndex,
            quizConfig,
            answerResults,
            selectedByQuestion,
            fillInputsByQuestion,
            updatedAt: Date.now()
        } : null;
        runTransition(() => {
            setSubjectLastSession(targetSubjectId, snapshot);
            setCurrentMode('dashboard');
        });
    };
    // Deliberately reveal an unattempted objective answer as a failed recall, not a silent skip.
    const revealQuizAnswer=()=>{
        const q=currentQuestion;
        if(!q||q.type==='big'||!claimQuizAnswer(q))return;
        const answer='忘记了';
        const id=crypto.randomUUID();
        setIsAnswered(true);setShowExplanation(true);
        setSelectedByQuestion(prev=>({...prev,[q.id]:selectedIndices}));
        if(q.type==='fill')setFillInputsByQuestion(prev=>({...prev,[q.id]:fillInputs}));
        applyResultStats(q.id,false);
        submitQuestionResult(q.id,false,q.question,q.category,answer,id);
        appendHistoryEntry({id,questionId:q.id,...hanziHistoryRevision(q.id),...(!isPrivateQuestionId(q.id)?{questionTitle:q.question,userAnswer:answer}:{}),action:'answer',isCorrect:false,timestamp:new Date().toISOString()});
    };
    // Window listener only while a regular practice screen is active; smart learning owns its keys.
    useEffect(()=>{
        if(!active||!['quiz','memorize','mistakes','favorites'].includes(currentMode)||!currentQuestion||showLoginScreen||showUploadModal||showAiModal||showApiSettingsModal||showResetModal||showUpdateModal||selectorModal.open||viewingRankQuestion)return;
        const onKey=e=>{
            if(completionPendingRef.current||ignoreQuizShortcut(e))return;
            const q=currentQuestion;
            const action=quizShortcutAction(e.key,{mode:currentMode,type:q.type,answered:isAnswered,selectedCount:selectedIndices.length,optionCount:q.options?.length||0,canGoBack:currentIndex>0});
            if(!action)return;
            // Keep Enter/Space activation for non-answer controls reached with Tab.
            const focused=e.target?.closest?.('button,a[href],[role="button"]');
            if((e.key===' '||e.key==='Enter')&&focused&&!focused.hasAttribute('data-quiz-option')&&!focused.hasAttribute('data-quiz-action'))return;
            e.preventDefault();
            switch(action.type){
                case 'exit':exitToDashboard();break;
                case 'previous':prevQuestion();break;
                case 'next':nextQuestion();break;
                case 'memorize':handleMemorizeCheck();break;
                case 'option':handleOptionClick(action.index);break;
                case 'submit':submitAnswer();break;
                case 'submit-fill':document.querySelector('[data-quiz-fill-submit]:not([disabled])')?.click();break;
                case 'reveal':revealQuizAnswer();break;
            }
        };
        window.addEventListener('keydown',onKey);
        return ()=>window.removeEventListener('keydown',onKey);
    });
    const resetSubjectWorkspace = (nextSubjectId = null, animate = true) => {
        cancelSessionSaveRef.current?.();
        const targetSubjectId = selectedSubject || lastSelectedSubjectRef.current;
        if (targetSubjectId && shouldPersistSession({
            mode: currentMode,
            questions,
            currentIndex,
            answerResults
        })) {
            setSubjectLastSession(targetSubjectId, {
                subjectId: targetSubjectId,
                mode: currentMode,
                questions,
                currentIndex,
                quizConfig,
                answerResults,
                selectedByQuestion,
                fillInputsByQuestion,
                updatedAt: Date.now()
            });
        }
        const reset = () => {
            setSelectedSubject(nextSubjectId);
            setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);trialCurrentQuestionIdRef.current=null;
            setAllQuestionBank({});
            setBankStatus('idle');
            setCurrentMode('dashboard');
            setQuestions([]);
            setCurrentIndex(0);
            setAnswerResults({});
            setSelectedByQuestion({});
            setFillInputsByQuestion({});
            setSelectedIndices([]);
            setFillInputs([]);
            setIsAnswered(false);
            setShowExplanation(false);
            setIsSearchOpen(false);
            setShowSearchResults(false);
            setSearchKeyword('');
            setSearchResults([]);
            setSearchFilters({ lectureId: 0, type: 'all', includeAnswered: true, includeUnanswered: true, onlyFavorites: false });
            setErrorMsg(null);
            setQuizConfig(prev => ({ ...prev, lectureId: 0 }));
        };
        if (animate === false) reset(); else runTransition(reset);
    };
    const switchSubject = (animate = true) => resetSubjectWorkspace(null, animate);
    const selectBank = (nextId) => {
        if (!nextId || nextId === selectedSubject) return;
        resetSubjectWorkspace(nextId, true);
    };
    const quickSwitchBanks = useMemo(() => {
        let overrides = {};
        let sortOrder = [];
        try {
            const rawOverrides = localStorage.getItem('hf_subject_overrides');
            if (rawOverrides) overrides = JSON.parse(rawOverrides) || {};
        } catch { /* 本地存储不可用时使用默认名称 */ }
        try {
            const rawOrder = localStorage.getItem('hf_subject_sort_order');
            if (rawOrder) sortOrder = JSON.parse(rawOrder) || [];
        } catch { /* 本地存储不可用时使用默认排序 */ }
        const isGuest = !currentUser;
        let list = allSubjects
            .filter(s => s.isCustom || (!isGuest && isMyBank(s, bankChoices)))
            .map(s => {
                const override = overrides[s.id] || {};
                return {
                    ...s,
                    name: override.name || s.name,
                    shortName: override.shortName || s.shortName,
                };
            });
        if (Array.isArray(sortOrder) && sortOrder.length > 0) {
            const orderMap = Object.fromEntries(sortOrder.map((id, index) => [id, index]));
            list.sort((a, b) => (orderMap[a.id] ?? 999) - (orderMap[b.id] ?? 999));
        } else {
            list.sort((a, b) => {
                const timeA = a.lastBrushedTime ? new Date(a.lastBrushedTime).getTime() : 0;
                const timeB = b.lastBrushedTime ? new Date(b.lastBrushedTime).getTime() : 0;
                return timeB - timeA;
            });
        }
        if (currentSubject && !list.some(s => s.id === currentSubject.id)) {
            const override = overrides[currentSubject.id] || {};
            list = [{
                ...currentSubject,
                name: override.name || currentSubject.name,
                shortName: override.shortName || currentSubject.shortName,
            }, ...list];
        }
        return list.map(s => ({
            id: s.id,
            name: s.shortName || s.name,
            fullName: s.name,
            isCustom: Boolean(s.isCustom),
            privateBank: Boolean(s.privateBank),
        }));
    }, [allSubjects, bankChoices, currentUser, currentSubject]);
    const activeQuickBank = quickSwitchBanks.find(bank => bank.id === (currentSubject?.id || selectedSubject));
    useLayoutEffect(() => {
        if ((inSquare || !active) && selectedSubject) switchSubject(false);
        if (!active) {
            setShowUploadModal(false);setShowAiModal(false);setShowApiSettingsModal(false);
            if(selectorResolveRef.current)closeSubjectSelectorModal(null);
        }
    }, [inSquare, active]);
    const handledRestoreKeyRef = useRef(null);
    useLayoutEffect(() => {
        const restoreId = locationState?.restoreSubjectId;
        if (!active || pathname !== '/' || !restoreId || handledRestoreKeyRef.current === locationKey) return;
        if (!allSubjects.some(subject => subject.id === restoreId)) return;
        handledRestoreKeyRef.current = locationKey;
        resetSubjectWorkspace(restoreId, false);
        navigate('/', { replace: true, state: null });
    }, [active, pathname, locationState, locationKey, allSubjects, navigate]);
    // 内置题库已有内容版本校验，升级时无需逐个清空本地版本。
    const handleAppRefresh = () => forceAppReload({reuseAssets:true});
    const startPrivateBankTrial=({bank,bankData,rows,progress,snapshotKey})=>{
        if(!bank?.bankId||!Array.isArray(rows)||!rows.length||rows.length>30||!snapshotKey)return;
        const grouped=bankData&&Object.keys(bankData).length?bankData:rows.reduce((result,q)=>{(result[q.lectureId]??=[]).push(q);return result;},{});
        const chapterOptions=[...new Map(rows.map(q=>[q.lectureId,{id:q.lectureId,name:q.category||('章节 '+q.lectureId)}])).values()];
        const subject={
            ...bank,
            id:'trial-'+bank.bankId,
            bankId:bank.bankId,
            isCustom:true,
            privateBank:false,
            trialOnly:true,
            snapshotKey,
            learningSubject:'custom_trial_'+bank.bankId+'_'+snapshotKey,
            questionBank:grouped,
            lectures:chapterOptions.map(ch=>({id:ch.id,name:ch.name})),
            questionCount:rows.length,
            fullQuestionCount:Number(bank.questionCount)||rows.length,
            trialCount:rows.length
        };
        const localProgress=writePrivateBankTrialProgress(bank.bankId,currentUser?.id,progress||readPrivateBankTrialProgress(bank.bankId,currentUser?.id));
        if(currentUser?.id&&JSON.stringify(readPrivateBankTrialProgress(bank.bankId,currentUser.id))===JSON.stringify(localProgress))writePrivateBankTrialProgress(bank.bankId,null,emptyPrivateBankTrialProgress());
        trialCurrentQuestionIdRef.current=null;
        setTrialSubject(subject);setTrialProgress(localProgress);setShowTrialUnlock(false);setTrialUnlockContext(null);
        runTransition(()=>{
            setSelectedSubject(subject.id);setAllQuestionBank({});setBankStatus('idle');
            setCurrentMode('dashboard');setQuestions([]);setCurrentIndex(0);setAnswerResults({});
            setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);
            setIsAnswered(false);setShowExplanation(false);setSearchKeyword('');setSearchResults([]);
            setShowSearchResults(false);setIsSearchOpen(false);setViewingRankQuestion(null);
            setQuizConfig({lectureId:0,count:20,type:'all',filter:'all'});setSearchFilters({lectureId:0,type:'all',includeAnswered:true,includeUnanswered:true,onlyFavorites:false});
            if (inSquare) navigate('/', {replace:true, flushSync:true});
        });
    };
    const resumeTrialAfterUnlock=(raw,resume)=>{
        if(!currentUser?.id||!raw?.bankId)return;
        addPrivateSubject(raw);
        pendingTrialResumeRef.current={...resume,subjectId:'private-'+raw.bankId,uid:String(currentUser.id)};
        trialCurrentQuestionIdRef.current=null;
        setTrialSubject(null);setTrialProgress(null);setShowTrialUnlock(false);setTrialUnlockContext(null);
        setTrialLearningResume(null);setCurrentMode('dashboard');setBankStatus('idle');setAllQuestionBank({});
        setQuestions([]);setCurrentIndex(0);setAnswerResults({});setSelectedByQuestion({});setFillInputsByQuestion({});setSelectedIndices([]);setFillInputs([]);setIsAnswered(false);setShowExplanation(false);setViewingRankQuestion(null);setSearchResults([]);setShowSearchResults(false);setIsSearchOpen(false);
        setSelectedSubject('private-'+raw.bankId);
        if (inSquare) navigate('/', {replace:true, flushSync:true});
    };
    const openTrialUnlock=context=>{
        if(!activeTrialSubject)return;
        const supplied=context&&typeof context.mode==='string'?context:{};
        const mode=supplied.mode||(isSearchOpen&&showSearchResults?'search':currentMode==='smart-learning'?'smart-learning':currentMode==='browse'?'browse':'practice');
        const fallbackQuestionId=currentMode==='smart-learning'?trialCurrentQuestionIdRef.current:(['quiz','memorize','mistakes','favorites'].includes(currentMode)?questions[currentIndex]?.id:null);
        const questionId=supplied.questionId??fallbackQuestionId??null;
        setTrialUnlockContext({
            ...supplied,
            mode,
            questionId,
            ...(mode==='search'?{keyword:supplied.keyword??searchKeyword,filters:supplied.filters??searchFilters}:{})
        });
        setShowTrialUnlock(true);
    };
    const logout = () => {
        if (!window.confirm('确定要退出当前账号登录吗？')) return;
        api.logout();
        setCurrentUser(null);
        setShowLoginScreen(false);
        if (selectedSubject) switchSubject(false);
    };
    const appNavActions = {
        refresh: handleAppRefresh,
        account: { user: currentUser, login: () => setShowLoginScreen(true), logout },
    };
    const appNavLeadActions = <NavDataMenu dataMenu={{
        sync: () => handleManualSync(),
        restore: () => handleManualRestore(),
        exportData: handleExportProgress,
        importData: () => importInputRef.current?.click(),
        syncing: syncStatus === 'uploading',
        restoring: syncStatus === 'downloading',
        cloudSync: Boolean(currentUser?.privacy?.cloudSync),
    }} />;
    const renderBankSquare = (visible) => (
        <BankSquare active={visible} navActions={appNavActions} navLeadActions={appNavLeadActions} key={String(currentUser?.id ?? 'guest')} subjects={squareSubjects}
                choices={bankChoices} isGuest={!currentUser} onChange={changeBank}
                onRequireLogin={() => setShowLoginScreen(true)} onUnlockPrivateBank={addPrivateSubject}
                onTrialStart={startPrivateBankTrial}
                onTrialResume={resumeTrialAfterUnlock}
                currentUser={currentUser} customSubjects={customSubjects}
                initialContribution={routeParams.get('subject') || ''} extensionContribution={routeParams.get('contribute') === 'extension'}>
            {visible && renderSubjectSelectionModal()}
        </BankSquare>
    );
    const renderSubjectSelector = () => (
        <>
            <SubjectSelector
                key={String(currentUser?.id ?? 'guest')}
                allSubjects={allSubjects}
                announcements={announcements}
                showUploadModal={showUploadModal}
                setShowUploadModal={setShowUploadModal}
                showAiModal={showAiModal}
                setShowAiModal={setShowAiModal}
                showApiSettingsModal={showApiSettingsModal}
                setShowApiSettingsModal={setShowApiSettingsModal}
                setSelectedSubject={(id) => {
                    runTransition(() => {
                        setSelectedSubject(id);
                        setBankStatus('idle');
                        setAllQuestionBank({});
                    });
                }}
                handleDeleteCustomSubject={handleDeleteCustomSubject}
                customSubjects={customSubjects}
                setCustomSubjects={setCustomSubjects}
                safeSet={safeSet}
                getBankCacheKey={getBankCacheKey}
                currentUser={currentUser}
                onForceRefresh={handleAppRefresh}
                onRequireLogin={() => setShowLoginScreen(true)}
                bankChoices={bankChoices}
                changeBank={changeBank}
                navActions={appNavActions}
                navLeadActions={appNavLeadActions}
                onlineCount={onlineCount}
                siteMetrics={siteMetrics}
                showStarNotice={starNotice.show}
                onDismissStarNotice={starNotice.close}
            />
            {renderSubjectSelectionModal()}
        </>
    );
    const openMobilePracticeFilters = () => {
        setMobileDraftQuizConfig({...quizConfig});
        setMobileDraftThreshold(masterThreshold);
        setMobileDraftCustomThreshold(String(masterThreshold));
        setShowMobilePracticeFilters(true);
    };
    const applyMobilePracticeFilters = () => {
        if (!mobileDraftQuizConfig) return;
        setQuizConfig({...mobileDraftQuizConfig});
        const parsedThreshold = Number.parseInt(mobileDraftCustomThreshold, 10);
        handleMasterThresholdChange(Number.isFinite(parsedThreshold) && parsedThreshold >= 1 ? parsedThreshold : mobileDraftThreshold);
        setShowMobilePracticeFilters(false);
    };
    const renderQuestionCountPicker = (config,setConfig,id,wrapOnMobile=false) => {
        const update=patch=>setConfig(previous=>({...((previous||config)),...patch}));
        return (
            <>
                <Segmented
                    label="题目数量"
                    value={config.count}
                    onChange={count=>update({count})}
                    wrapOnMobile={wrapOnMobile}
                    options={[10,20,50,'all','custom'].map(value=>({value,label:value==='all'?'全部':value==='custom'?'自定义':value}))}
                />
                {config.count==='custom'&&(
                    <div className="mt-2 flex items-center gap-2">
                        <label htmlFor={id} className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">自定义题量</label>
                        <input
                            id={id}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            max="10000"
                            step="1"
                            value={config.customCount??20}
                            onChange={event=>update({customCount:event.target.value})}
                            className="h-9 w-28 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500 dark:focus:ring-blue-950"
                            aria-label="自定义题目数量"
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">道</span>
                    </div>
                )}
            </>
        );
    };
    const renderQuestionTypePicker = (config,setConfig,wrapOnMobile=false) => {
        const selected=normalizeQuizQuestionTypes(config.type);
        const allSelected=selected.length===QUIZ_QUESTION_TYPE_VALUES.length;
        const update=value=>setConfig(previous=>{
            const current=previous||config;
            return {...current,type:toggleQuizQuestionType(value,current.type)};
        });
        const options=[{value:'all',label:'全部'},...QUIZ_QUESTION_TYPES];
        return (
            <div role="group" aria-label="题目类型" className={cn(SEGMENT_TRACK,wrapOnMobile&&'flex-wrap md:flex-nowrap')}>
                {options.map(option=>{
                    const active=option.value==='all'?allSelected:selected.includes(option.value);
                    return (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={active}
                            onClick={()=>update(option.value)}
                            className={segmentedItem(active,cn(wrapOnMobile?'basis-1/3 md:basis-0 md:flex-1':'flex-1'))}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
        );
    };
    const mobileQuizCountLabel = quizConfig.count === 'all' ? '全部题目' : quizConfig.count === 'custom' ? `${quizConfig.customCount || '自定义'} 道题` : `${quizConfig.count} 道题`;
    const selectedQuizTypes=normalizeQuizQuestionTypes(quizConfig.type);
    const mobileQuizTypeLabel = selectedQuizTypes.length===QUIZ_QUESTION_TYPE_VALUES.length
        ? '全部题型'
        : selectedQuizTypes.length
            ? QUIZ_QUESTION_TYPES.filter(item=>selectedQuizTypes.includes(item.value)).map(item=>item.label).join('、')
            : '未选题型';
    const mobileQuizFilterLabel = ({all:'随机',new:'未做',unmastered:'未掌握',mastered:'已掌握',wrong:'错题',favorite:'收藏'})[quizConfig.filter] || '随机';
    const renderDashboard = () => (
        <div className="flex flex-1 flex-col">
            <PageNav
                activeTab="/square" onHome={switchSubject} navActions={appNavActions}
                currentBank={{
                    id: currentSubject?.id || selectedSubject,
                    name: activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name || '刷题系统',
                    fullName: activeQuickBank?.fullName || currentSubject?.name,
                    banks: quickSwitchBanks,
                    onSelect: selectBank,
                    onBack: switchSubject,
                }}
                actions={<DashboardNavActions syncMsg={syncMsg} syncStatus={syncStatus} currentUser={currentUser} onToggleSearch={() => setIsSearchOpen(!isSearchOpen)} />}
            />
            <div style={{ viewTransitionName: `card-${selectedSubject}` }} className="min-h-0 flex-1">
            <DashboardPage
            header={
                <>
                    <h1 className="sr-only">{currentSubject?.name || currentSubject?.shortName || '刷题系统'}</h1>
                    <DashboardMeta className="mb-2 shrink-0" contributor={currentSubject?.contributor} syncMsg={syncMsg} syncStatus={syncStatus} />
                </>
            }
            searchPanel={
                <>
                    <DashboardSearchPanel
                        open={isSearchOpen}
                        searchKeyword={searchKeyword}
                        setSearchKeyword={setSearchKeyword}
                        searchFilters={searchFilters}
                        setSearchFilters={setSearchFilters}
                        chapterOptions={getSubjectChapterOptions(currentSubject)}
                        performSearch={performSearch}
                        searchResults={searchResults}
                        showSearchResults={showSearchResults}
                        setSearchResults={setSearchResults}
                        setShowSearchResults={setShowSearchResults}
                        openSearchQuestion={openSearchQuestion}
                        setIsSearchOpen={setIsSearchOpen}
                        favoriteIds={effectiveFavoriteIds}
                        privateBankProvider={activePrivateBankProvider}
                        mobileOnly
                    />
                    <DashboardSearchPanel
                        open={isSearchOpen}
                        searchSectionRef={searchSectionRef}
                        searchKeyword={searchKeyword}
                        setSearchKeyword={setSearchKeyword}
                        searchFilters={searchFilters}
                        setSearchFilters={setSearchFilters}
                        chapterOptions={getSubjectChapterOptions(currentSubject)}
                        performSearch={performSearch}
                        searchResults={searchResults}
                        showSearchResults={showSearchResults}
                        setSearchResults={setSearchResults}
                        setShowSearchResults={setShowSearchResults}
                        openSearchQuestion={openSearchQuestion}
                        setIsSearchOpen={setIsSearchOpen}
                        favoriteIds={effectiveFavoriteIds}
                        privateBankProvider={activePrivateBankProvider}
                        desktopOnly
                    />
                    {activeTrialSubject&&isSearchOpen&&<PrivateBankUnlockGate label="解锁全部题库，获取更多搜索结果" onUnlock={()=>openTrialUnlock({mode:'search',keyword:searchKeyword,filters:searchFilters})}/>}
                </>
            }
            resetModal={
                <ResetConfirmModal
                    open={showResetModal}
                    currentUser={currentUser}
                    trialMode={!!activeTrialSubject}
                    onCancel={() => setShowResetModal(false)}
                    onConfirm={performReset}
                />
            }
        >
            <DashboardMainContentShell>
                    {activeTrialSubject&&<section className="lg:col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">免费试用</span><strong className="text-sm text-indigo-950 dark:text-indigo-100">当前体验 {activeTrialSubject.trialCount} 道固定试用题</strong></div><p className="mt-1 text-xs leading-relaxed text-indigo-800/80 dark:text-indigo-200/80">完整题库共 {activeTrialSubject.fullQuestionCount} 道；搜索、学习、错题和速览均只在试用题范围内运行。试用进度保存在本机，解锁后可迁移。</p></div>
                        <div className="flex shrink-0 flex-wrap gap-2"><button type="button" onClick={()=>openTrialUnlock({mode:'dashboard'})} className="min-h-9 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700">解锁完整题库</button><button type="button" onClick={switchSubject} className="min-h-9 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200">退出试用</button></div>
                    </section>}
                    {!activeTrialSubject && <div className="flex flex-col gap-3 lg:col-span-12">
                    <CloudSyncNotice user={currentUser}/>
                    {announcements.filter(announcement =>
                        announcement.placement === 'banner' &&
                        (!announcement.courseId || announcement.courseId === selectedSubject)
                    ).map(announcement => (
                        <AnnouncementBanner key={announcement.id} announcement={announcement}>
                            {announcement.showHanziChanges && selectedSubject === 'cql-hanzi' && (
                                    <details className="rounded-xl border border-amber-200 p-3 dark:border-amber-900/60">
                                        <summary className="cursor-pointer text-sm font-bold text-amber-900 dark:text-amber-200">答案变更 · {hanziNoticeChanges.length} 道（已学过 {hanziNoticeChanges.filter(c=>hanziRevisionSeen(c.questionId)).length} 道）</summary>
                                        <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">仅列出正确答案实际变化的题目；旧版冲突题仅在有学习记录证明曾接触该版本时显示。</p>
                                        <div className="mt-3 space-y-2">
                                          {[...hanziNoticeChanges].sort((a,b)=>Number(hanziRevisionSeen(b.questionId))-Number(hanziRevisionSeen(a.questionId))).map(c=><article key={c.questionId} className="rounded-lg border border-amber-200/60 p-3 text-xs leading-6 text-amber-900 dark:border-amber-900/50 dark:text-amber-100">
                                            {hanziRevisionSeen(c.questionId)&&<p className="font-bold text-rose-700 dark:text-rose-300">此前已学习 · 请重点复核</p>}
                                            <p className="font-semibold">{c.question}</p><p>旧版：{c.oldAnswer}</p><p>新版：<strong>{c.newAnswer}</strong>{c.legacyQuestionId?'（旧版冲突答案）':''}</p>
                                          </article>)}
                                        </div>
                                    </details>
                            )}
                        </AnnouncementBanner>
                    ))}
                    </div>}
                    {/* 左侧主内容：先选学习方式，再调整练习设置 */}
                    <div className="flex flex-col gap-4 lg:col-span-8">
                        <section className="rounded-card border border-slate-200/80 bg-white p-4 shadow-lg shadow-slate-200/60 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
                            <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><Settings size={20} aria-hidden="true"/></span>
                                <div className="min-w-0">
                                    <h2 className="text-lg font-semibold leading-7 text-slate-950 dark:text-slate-50">开始新的练习</h2>
                                    <p className="text-[13px] leading-5 text-slate-600 dark:text-slate-400">自定义你的刷题计划</p>
                                    {currentSubject?.privateBank&&bankStatus==='ready'&&privateBankAccessMode&&(
                                        <p className={cn('mt-1 text-[11px] leading-4',privateBankAccessMode.mode==='offline'?'text-amber-700 dark:text-amber-300':'text-emerald-700 dark:text-emerald-300')}>
                                            {privateBankAccessMode.versionChanged
                                                ?'题库已有新版本 · 当前练习不受影响，下次进入需联网更新'
                                                :privateBankAccessMode.serverAccessRevoked
                                                    ?'当前练习继续可用 · 下次进入需重新联网授权'
                                                    :privateBankAccessMode.mode==='offline'
                                                        ?(privateBankAccessMode.checking?'离线题库已就绪 · 正在后台验证授权':'离线学习 · 授权有效至 ')+privateBankOfflineTime(privateBankAccessMode.expiresAt)
                                                        :privateBankAccessMode.offlineReady?'在线已验证 · 离线授权至 '+privateBankOfflineTime(privateBankAccessMode.expiresAt):'在线已验证 · 本机离线存储暂不可用'}
                                        </p>
                                    )}
                                </div>
                            </div>
                            {bankStatus === 'loading' && (
                                <div className="mt-4" role="status">
                                    <div className="mb-1.5 flex items-center justify-between text-[13px]">
                                        <span className="text-slate-600 dark:text-slate-400">{bankProgress}</span>
                                        <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">{bankProgressIndeterminate?'处理中':`${bankPercent}%`}</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[.06] dark:bg-white/10">
                                        <div className={cn('h-full rounded-full bg-blue-600 dark:bg-blue-400', bankProgressIndeterminate?'qbank-loading-sweep':'transition-[width] duration-300 ease-out')} style={bankProgressIndeterminate?undefined:{width:`${bankPercent}%`}}/>
                                    </div>
                                </div>
                            )}
                            {bankStatus === 'error' && errorMsg && (
                                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">{errorMsg}</p>
                            )}
                            <div data-dashboard-config className="mt-5 hidden grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid md:grid-cols-2 md:gap-5 dark:border-slate-800">
                                <div className="md:col-span-2">
                                    <label htmlFor="quiz-lecture-select" className={FIELD_LABEL}>题库章节</label>
                                    <select id="quiz-lecture-select" value={quizConfig.lectureId} onChange={e => setQuizConfig({
                                        ...quizConfig,
                                        lectureId: Number(e.target.value)
                                    })} className={SELECT_CLASS}>
                                        <option value={0}>📚 综合练习 (所有章节)</option>
                                        {getSubjectChapterOptions(currentSubject).map(l => <option key={l.id} value={l.id}>{l.name} ({activePrivateBankSummary?.chapters.find(ch=>Number(ch.id)===Number(l.id))?.count ?? allQuestionBank[l.id]?.length ?? 0}题)</option>)}
                                    </select>
                                </div>
                                <div>
                                    <div className={FIELD_LABEL}>题目数量</div>
                                    {renderQuestionCountPicker(quizConfig,setQuizConfig,'quiz-count-custom-desktop')}
                                </div>
                                <div>
                                    <div className={FIELD_LABEL}>题目类型</div>
                                    {renderQuestionTypePicker(quizConfig,setQuizConfig)}
                                </div>
                                <div className="md:col-span-2">
                                    <div className={FIELD_LABEL}>模式</div>
                                    <Segmented wrapOnMobile label="模式" value={quizConfig.filter} onChange={filter => setQuizConfig({...quizConfig, filter})} options={[
                                        {v:'all',l:'随机'},{v:'new',l:'未做'},{v:'unmastered',l:'未掌握'},{v:'mastered',l:'已掌握'},{v:'wrong',l:'错题'},{v:'favorite',l:'收藏'},
                                    ].map(m => ({value:m.v, label:m.l}))}/>
                                </div>
                                <div className="md:col-span-2">
                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                        <label htmlFor="master-threshold-input" id="master-threshold-label" className={cn(FIELD_LABEL, 'mb-0')}>自动掌握阈值</label>
                                        <span id="master-threshold-help" className="text-[13px] text-slate-600 dark:text-slate-400">连续答对 {masterThreshold} 遍自动掌握（答错重置）</span>
                                    </div>
                                    <div role="group" aria-labelledby="master-threshold-label" className={cn(SEGMENT_TRACK, 'mt-2 flex-wrap')}>
                                        {[1, 2, 3, 5].map(n => (
                                            <button key={n} type="button" onClick={() => handleMasterThresholdChange(n)} aria-pressed={masterThreshold === n}
                                                    className={segmentedItem(masterThreshold === n, cn('flex-1', masterThreshold === n && '!text-emerald-700 dark:!text-emerald-400'))}>
                                                {n === 2 ? '2遍(默认)' : `${n}遍`}
                                            </button>
                                        ))}
                                        <div className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">自定义</span>
                                            <input
                                                id="master-threshold-input"
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                maxLength={2}
                                                aria-describedby="master-threshold-help"
                                                value={customThresholdInput}
                                                onChange={(e) => {
                                                    const digits = e.target.value.replace(/[^0-9]/g, '');
                                                    setCustomThresholdInput(digits);
                                                    if (digits) {
                                                        const parsed = Number.parseInt(digits, 10);
                                                        if (parsed >= 1) {
                                                            const clamped = clampMasterThreshold(parsed);
                                                            saveMasterThreshold(clamped);
                                                            setMasterThreshold(clamped);
                                                        }
                                                    }
                                                }}
                                                onBlur={() => handleMasterThresholdChange(customThresholdInput)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        handleMasterThresholdChange(customThresholdInput);
                                                        e.currentTarget.blur();
                                                    }
                                                }}
                                                className="w-10 border-b border-slate-300 bg-transparent text-center text-base font-bold text-slate-800 outline-none focus:border-green-500 dark:border-slate-700 dark:text-slate-100"
                                            />
                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">遍</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="mt-4 space-y-3 md:hidden">
                                <div>
                                    <label htmlFor="quiz-lecture-select-mobile" className={FIELD_LABEL}>题库章节</label>
                                    <select id="quiz-lecture-select-mobile" value={quizConfig.lectureId} onChange={e => setQuizConfig({...quizConfig, lectureId:Number(e.target.value)})} className={SELECT_CLASS}>
                                        <option value={0}>📚 综合练习（所有章节）</option>
                                        {getSubjectChapterOptions(currentSubject).map(l => <option key={l.id} value={l.id}>{l.name} ({activePrivateBankSummary?.chapters.find(ch=>Number(ch.id)===Number(l.id))?.count ?? allQuestionBank[l.id]?.length ?? 0}题)</option>)}
                                    </select>
                                </div>
                                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700 dark:bg-slate-950/45">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">当前练习条件</span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">可随时调整</span>
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        {[mobileQuizCountLabel,mobileQuizTypeLabel,mobileQuizFilterLabel,`自动掌握 ${masterThreshold} 遍`].map(label => (
                                            <span key={label} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">{label}</span>
                                        ))}
                                    </div>
                                    <button type="button" onClick={openMobilePracticeFilters} className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-300">
                                        <Settings size={16} aria-hidden="true"/>调整筛选条件
                                    </button>
                                </div>
                            </div>
                            {showMobilePracticeFilters && (
                                <div className="fixed inset-0 z-[150] flex items-end bg-slate-950/55 backdrop-blur-[2px] md:hidden" onClick={() => setShowMobilePracticeFilters(false)}>
                                    <section role="dialog" aria-modal="true" aria-labelledby="mobile-practice-filter-title" className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={event => event.stopPropagation()}>
                                        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
                                            <div className="min-w-0">
                                                <h3 id="mobile-practice-filter-title" className="text-base font-bold text-slate-900 dark:text-slate-100">调整筛选条件</h3>
                                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">修改后应用，练习入口保持在页面下方</p>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-3">
                                                <button type="button" onClick={() => {
                                                    setMobileDraftQuizConfig(previous => ({...(previous || quizConfig),count:20,customCount:20,type:[...QUIZ_QUESTION_TYPE_VALUES],filter:'all'}));
                                                    setMobileDraftThreshold(2);
                                                    setMobileDraftCustomThreshold('2');
                                                }} className="text-sm font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-300">重置</button>
                                                <button type="button" aria-label="关闭筛选面板" onClick={() => setShowMobilePracticeFilters(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"><X size={18} aria-hidden="true"/></button>
                                            </div>
                                        </div>
                                        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
                                            <div>
                                                <div className={FIELD_LABEL}>题目数量</div>
                                                {renderQuestionCountPicker(mobileDraftQuizConfig||quizConfig,setMobileDraftQuizConfig,'quiz-count-custom-mobile',true)}
                                            </div>
                                            <div>
                                                <div className={FIELD_LABEL}>题目类型</div>
                                                {renderQuestionTypePicker(mobileDraftQuizConfig||quizConfig,setMobileDraftQuizConfig,true)}
                                            </div>
                                            <div>
                                                <div className={FIELD_LABEL}>练习模式</div>
                                                <Segmented wrapOnMobile label="练习模式" value={mobileDraftQuizConfig?.filter ?? quizConfig.filter} onChange={filter => setMobileDraftQuizConfig(previous => ({...(previous || quizConfig),filter}))} options={[
                                                    {value:'all',label:'随机'},{value:'new',label:'未做'},{value:'unmastered',label:'未掌握'},{value:'mastered',label:'已掌握'},{value:'wrong',label:'错题'},{value:'favorite',label:'收藏'},
                                                ]}/>
                                            </div>
                                            <details className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-950/45">
                                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                                                    <span>高级设置 · 自动掌握阈值</span>
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{mobileDraftThreshold} 遍</span>
                                                </summary>
                                                <div className="mt-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                                        <span className="text-xs text-slate-600 dark:text-slate-400">连续答对指定次数后自动掌握，答错重置</span>
                                                    </div>
                                                    <div role="group" aria-label="自动掌握阈值" className={cn(SEGMENT_TRACK,'mt-2 flex-wrap')}>
                                                        {[1,2,3,5].map(n => (
                                                            <button key={n} type="button" onClick={() => {setMobileDraftThreshold(n);setMobileDraftCustomThreshold(String(n));}} aria-pressed={mobileDraftThreshold===n} className={segmentedItem(mobileDraftThreshold===n,cn('flex-1',mobileDraftThreshold===n&&'!text-emerald-700 dark:!text-emerald-400'))}>{n===2?'2遍(默认)':`${n}遍`}</button>
                                                        ))}
                                                        <div className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-slate-900">
                                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">自定义</span>
                                                            <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2} aria-label="自定义自动掌握遍数" value={mobileDraftCustomThreshold} onChange={event => {
                                                                const digits = event.target.value.replace(/[^0-9]/g,'');
                                                                setMobileDraftCustomThreshold(digits);
                                                                const parsed = Number.parseInt(digits,10);
                                                                if (digits && parsed >= 1) setMobileDraftThreshold(clampMasterThreshold(parsed));
                                                            }} className="w-10 border-b border-slate-300 bg-transparent text-center text-base font-bold text-slate-800 outline-none focus:border-green-500 dark:border-slate-700 dark:text-slate-100"/>
                                                            <span className="text-[13px] font-medium text-slate-600 dark:text-slate-400">遍</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </details>
                                        </div>
                                        <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-900">
                                            <button type="button" onClick={() => setShowMobilePracticeFilters(false)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">取消</button>
                                            <button type="button" onClick={applyMobilePracticeFilters} disabled={!mobileDraftQuizConfig || bankStatus!=='ready'} className="min-h-11 rounded-xl bg-blue-600 px-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">应用筛选条件</button>
                                        </div>
                                    </section>
                                </div>
                            )}
                            {/* 四个学习入口全部保留：手机端 2×2，宽屏端一行 */}
                            <div data-dashboard-modes className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                                {[
                                    {id:'smart-learning',title:'智能学习',subtitle:'考试计划 · 科学记忆',icon:Brain,style:'border border-indigo-500/20 bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-violet-500/30',action:()=>runTransition(()=>setCurrentMode('smart-learning'),{animateNavCenter:true})},
                                    {id:'browse',title:'题库速览',subtitle:'完整题库 · 连续阅读',icon:Layers,style:'border-2 border-teal-100 bg-gradient-to-br from-white to-teal-50/70 text-teal-700 shadow-md shadow-teal-100/60 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg dark:border-teal-900/60 dark:from-slate-900 dark:to-teal-950/20 dark:text-teal-300 dark:shadow-none',action:()=>runTransition(()=>setCurrentMode('browse'))},
                                    {id:'quiz',title:'开始刷题',subtitle:'独立作答 · 检验掌握',icon:CheckCircle,style:'border border-blue-500/20 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30',action:()=>generateAndStartQuiz('quiz')},
                                    {id:'memorize',title:'背题模式',subtitle:'逐题记忆 · 答案学习',icon:BookOpen,style:'border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 text-blue-700 shadow-md shadow-blue-100/60 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-indigo-950/20 dark:text-blue-300 dark:shadow-none',action:()=>generateAndStartQuiz('memorize')},
                                ].map(({id,title,subtitle,icon:ModeIcon,style,action})=>(
                                    <button key={id} type="button" disabled={bankStatus!=='ready'} onClick={action}
                                            className={cn('qb-press flex min-w-0 min-h-[6.5rem] flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center font-bold transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 lg:min-h-[7rem]',style)}>
                                        <ModeIcon size={24} aria-hidden="true"/>
                                        <span className="text-[15px] font-bold leading-tight sm:text-base">{title}</span>
                                        <span className={cn('text-[11px] font-medium leading-4 sm:text-xs',id==='smart-learning'||id==='quiz'?'text-white/85':id==='browse'?'text-teal-700/75 dark:text-teal-300/75':'text-blue-700/80 dark:text-blue-300/80')}>{subtitle}</span>
                                    </button>
                                ))}
                            </div>
                            {bankStatus === 'ready' && !activeTrialSubject && (
                                <div className="mt-4 text-center">
                                    <button type="button" onClick={forceUpdateBank} className="rounded-lg px-2 py-1 text-[13px] text-slate-600 underline decoration-dotted underline-offset-4 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400">发现题库旧?
                                        点击强制更新缓存
                                    </button>
                                </div>
                            )}
                        </section>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                                {
                                    label: '总题库',
                                    val: bankStatus === 'ready' ? (activePrivateBankSummary?.questionCount ?? Object.values(allQuestionBank).flat().length) : '-',
                                    icon: Layers,
                                    color: 'text-slate-600 dark:text-slate-300',
                                    bg: 'bg-slate-100 dark:bg-slate-800',
                                },
                                {
                                    label: '已掌握',
                                    val: currentMasteredIds.size,
                                    icon: CheckCircle,
                                    color: 'text-green-600 dark:text-green-400',
                                    bg: 'bg-green-50 dark:bg-green-950/30',
                                },
                                {
                                    label: '已背诵',
                                    val: currentMemorizedIds.size,
                                    icon: Eye,
                                    color: 'text-purple-600 dark:text-purple-400',
                                    bg: 'bg-purple-50 dark:bg-purple-950/30',
                                },
                                {
                                    label: '正确率',
                                    val: currentBrushedIds.size ? Math.round(currentMasteredIds.size / currentBrushedIds.size * 100) + '%' : '-',
                                    icon: BarChart3,
                                    color: 'text-orange-600 dark:text-orange-400',
                                    bg: 'bg-orange-50 dark:bg-orange-950/30',
                                },
                            ].map((item) => (
                                <div key={item.label} className="flex items-center gap-3 rounded-card border border-slate-200/80 bg-white px-4 py-3.5 shadow-md shadow-slate-200/55 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
                                    <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', item.bg, item.color)}><item.icon size={20} aria-hidden="true"/></span>
                                    <div className="min-w-0">
                                        <div className="text-xl font-bold leading-7 tabular-nums text-slate-950 dark:text-slate-50">{item.val}</div>
                                        <div className="text-xs font-medium text-slate-600 dark:text-slate-400">{item.label}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    {/* 右侧栏：错题与收藏并排 + 易错题排行 + 数据报表 */}
                    <div className="flex min-h-0 flex-col gap-4 lg:col-span-4 lg:h-full">
                        <div className="grid shrink-0 grid-cols-1 gap-4 md:grid-cols-2">
                            <button type="button" onClick={startMistakeNotebook}
                                    className="qb-press group relative flex min-h-[8.75rem] flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-red-500 via-red-500 to-rose-600 p-4 text-left text-white shadow-lg shadow-red-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-300/60 sm:p-5 dark:shadow-red-950/30 dark:hover:shadow-red-950/45">
                                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110"/>
                                <span className="relative z-10 flex items-start justify-between gap-2">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><AlertTriangle size={20} aria-hidden="true"/></span>
                                    <span className="font-mono text-3xl font-bold leading-none tracking-tight">{currentWrongCount}</span>
                                </span>
                                <span className="relative z-10 block">
                                    <span className="block text-base font-bold leading-6">错题攻坚</span>
                                    <span className="block text-[13px] text-red-50/90">点击开始专项复习</span>
                                </span>
                            </button>
                            <button type="button" onClick={startFavoriteNotebook}
                                    className="qb-press group relative flex min-h-[8.75rem] flex-col justify-between gap-4 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 p-4 text-left text-white shadow-lg shadow-amber-200/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-amber-300/60 sm:p-5 dark:shadow-amber-950/35 dark:hover:shadow-amber-950/50">
                                <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-110"/>
                                <span className="relative z-10 flex items-start justify-between gap-2">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><Star size={20} aria-hidden="true"/></span>
                                    <span className="font-mono text-3xl font-bold leading-none tracking-tight">{currentFavoriteIds.size}</span>
                                </span>
                                <span className="relative z-10 block">
                                    <span className="block text-base font-bold leading-6">我的收藏</span>
                                    <span className="block text-[13px] text-amber-50/95">重点题目专项练习</span>
                                </span>
                            </button>
                            {lastSession && (
                                <button type="button" onClick={resumeLastSession} data-dashboard-resume
                                        className="md:col-span-2 qb-press group relative flex w-full items-center gap-3 overflow-hidden rounded-[1.5rem] border border-indigo-400/20 bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 px-4 py-3.5 text-left text-white shadow-lg shadow-indigo-200/70 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-300/60 dark:shadow-indigo-950/35 dark:hover:shadow-indigo-950/50">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-12 h-32 w-32 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><Bookmark size={20} aria-hidden="true"/></span>
                                    <span className="relative z-10 min-w-0 flex-1">
                                        <span className="block text-[15px] font-bold leading-6 text-white">继续上次的学习</span>
                                        <span className="block truncate text-[13px] text-indigo-100">{lastSession.mode === 'memorize' ? '背题模式' : (lastSession.mode === 'mistakes' ? '错题攻坚' : (lastSession.mode === 'favorites' ? '我的收藏' : '刷题模式'))} ·
                                            剩余 {lastSession.questions.length - lastSession.currentIndex} 题</span>
                                    </span>
                                    <ChevronRight size={20} aria-hidden="true" className="relative z-10 shrink-0 text-white/90"/>
                                </button>
                            )}

                            {currentSubject?.privateBank && !activeTrialSubject && (
                                <button type="button" onClick={() => runTransition(() => { setCurrentMode('ranking'); loadWrongQuestionRanking(selectedSubject, true); })} className="md:col-span-2 qb-press group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-orange-500 via-orange-500 to-amber-600 px-4 py-3.5 text-left text-white shadow-lg shadow-orange-200/75 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-300/60 dark:shadow-orange-950/30 dark:hover:shadow-orange-950/45">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><TrendingUp size={20} aria-hidden="true"/></span>
                                        <span className="block min-w-0">
                                            <span className="block text-[15px] font-bold leading-6">题库内部易错榜</span>
                                            <span className="block text-[13px] text-orange-50/90">查看本题库授权用户的匿名易错统计</span>
                                        </span>
                                    </span>
                                    <span className="relative z-10 shrink-0 text-xl" aria-hidden="true">📊</span>
                                </button>
                            )}
                            {!currentSubject?.isCustom && !currentSubject?.privateBank && (
                                <button type="button" onClick={() => runTransition(() => { setCurrentMode('ranking'); loadWrongQuestionRanking(); })} className="md:col-span-2 qb-press group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-orange-500 via-orange-500 to-amber-600 px-4 py-3.5 text-left text-white shadow-lg shadow-orange-200/75 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-orange-300/60 dark:shadow-orange-950/30 dark:hover:shadow-orange-950/45">
                                    <span aria-hidden="true" className="pointer-events-none absolute -right-7 -top-10 h-28 w-28 rounded-full bg-white/10"/>
                                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur-sm"><TrendingUp size={20} aria-hidden="true"/></span>
                                        <span className="block min-w-0">
                                            <span className="block text-[15px] font-bold leading-6">易错题排行</span>
                                            <span className="block text-[13px] text-orange-50/90">查看全站最易错的题目</span>
                                        </span>
                                    </span>
                                    <span className="relative z-10 shrink-0 text-xl" aria-hidden="true">📊</span>
                                </button>
                            )}
                        </div>
                        <Link
                            to={`/report?subject=${encodeURIComponent(selectedSubject)}`}
                            state={{ fromBank: { id: selectedSubject, name: activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name || '' } }}
                            className="qb-press group flex min-h-0 flex-col rounded-[1.5rem] border border-slate-200/80 bg-white p-5 no-underline shadow-lg shadow-slate-200/65 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/80 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/25 dark:hover:border-blue-900/70 dark:hover:shadow-black/35 lg:flex-1">
                            <div className="mb-4 flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"><PieChart size={20} aria-hidden="true"/></span>
                                <div className="min-w-0">
                                    <div className="text-base font-bold leading-6 text-slate-950 dark:text-slate-50">数据报表</div>
                                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">近7天学习趋势</div>
                                </div>
                            </div>
                            <div className="mb-4 grid grid-cols-2 gap-3">
                                <div className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white px-3 py-2.5 text-center shadow-inner shadow-slate-100/70 dark:border-slate-800/70 dark:from-slate-950/70 dark:to-slate-900 dark:shadow-none">
                                    <div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">累计已刷</div>
                                    <div className="text-xl font-bold leading-7 tabular-nums text-slate-800 dark:text-slate-100">{currentBrushedIds.size}</div>
                                </div>
                                <div className="rounded-xl border border-green-100 bg-gradient-to-br from-green-50 to-emerald-50/70 px-3 py-2.5 text-center shadow-inner shadow-green-100/70 dark:border-green-900/25 dark:from-green-950/30 dark:to-emerald-950/20 dark:shadow-none">
                                    <div className="mb-1 text-xs font-medium text-green-700 dark:text-green-400">已掌握</div>
                                    <div className="text-xl font-bold leading-7 tabular-nums text-green-700 dark:text-green-400">{currentMasteredIds.size}</div>
                                </div>
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col border-t border-slate-100 pt-3 dark:border-slate-800">
                                <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-400/90 dark:bg-emerald-300/90"/>已掌握</span>
                                        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-blue-400/90 dark:bg-blue-300/90"/>未掌握</span>
                                    </div>
                                    <span>按当前掌握状态</span>
                                </div>
                                <div className="flex h-28 items-end justify-between gap-2 lg:h-auto lg:min-h-[7rem] lg:flex-1">
                                    {weeklyStats.data.map((day, idx) => {
                                        const rawPercent = (day.count / weeklyStats.max) * 100;
                                        const heightPercent = day.count === 0 ? 8 : Math.max(15, rawPercent);
                                        const masteredPercent = day.count > 0 ? (day.masteredCount / day.count) * 100 : 0;
                                        const tooltip = `${day.count}条学习记录 · 已掌握 ${day.masteredCount} · 未掌握 ${day.unmasteredCount}`;
                                        return (
                                            <div key={idx} className="group/bar flex h-24 flex-1 flex-col items-center justify-end gap-1 lg:h-full">
                                                <div className="relative flex w-full flex-1 items-end justify-center">
                                                    {day.count > 0 && (
                                                        <div className="pointer-events-none absolute -top-7 z-10 mb-1 whitespace-nowrap rounded bg-slate-800 px-1.5 py-1 text-[10px] text-white opacity-0 transition-opacity group-hover/bar:opacity-100 dark:border dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">{tooltip}</div>
                                                    )}
                                                    <div
                                                        title={day.count > 0 ? tooltip : `${day.date}：暂无学习记录`}
                                                        aria-label={day.count > 0 ? tooltip : `${day.date}：暂无学习记录`}
                                                        style={{height: `${heightPercent}%`}}
                                                        className={cn('relative w-3.5 shrink-0 overflow-hidden rounded-t-lg transition-[height,filter] duration-500 ease-out md:w-4', day.isToday ? 'ring-1 ring-inset ring-blue-400/35 shadow-sm shadow-blue-200/30 dark:ring-blue-300/35 dark:shadow-blue-950/25' : '', day.count === 0 ? 'bg-slate-200/70 dark:bg-slate-800' : 'bg-slate-200/25 dark:bg-slate-800/35')}
                                                    >
                                                        {day.count > 0 && (
                                                            <>
                                                                {/* 蓝色作为整根学习记录柱的底色，绿色从底部覆盖已掌握部分；两者没有拼接缝。 */}
                                                                <div className="absolute inset-0 bg-gradient-to-t from-blue-400/95 to-blue-300/95 dark:from-blue-400 dark:to-blue-300"/>
                                                                {day.masteredCount > 0 && (
                                                                    <div
                                                                        className="absolute inset-x-0 bottom-0 z-10 rounded-t-lg bg-gradient-to-t from-emerald-400/95 to-emerald-300/95 dark:from-emerald-400 dark:to-emerald-300"
                                                                        style={{height: `${masteredPercent}%`}}
                                                                    />
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className={cn('text-xs tabular-nums', day.isToday ? 'font-semibold text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400')}>{day.date}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </Link>
                    </div>
            </DashboardMainContentShell>
        </DashboardPage>
        </div>
        </div>
    );
    // --- 修复版：计算最近7天刷题数据 ---
    const weeklyStats = (() => {
        const stats = [];
        const today = new Date();
        let maxCount = 5;
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(today.getDate() - i);
            d.setHours(0, 0, 0, 0);
            const dateStr = d.toLocaleDateString('zh-CN', {month: 'numeric', day: 'numeric'});
            const dayEntries = currentHistory.filter(h => {
                const hDate = new Date(h.timestamp);
                hDate.setHours(0, 0, 0, 0);
                return hDate.getTime() === d.getTime();
            });
            const count = dayEntries.length;
            const masteredCount = dayEntries.filter(entry => currentMasteredIds.has(entry.questionId)).length;
            const unmasteredCount = count - masteredCount;
            if (count > maxCount) maxCount = count;
            stats.push({date: dateStr, count, masteredCount, unmasteredCount, isToday: i === 0});
        }
        return {data: stats, max: maxCount};
    })();
    const renderCard = () => {
        const cardBankShortName = activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name);
        const modeMeta = currentMode === 'memorize'
            ? { label: '背题模式', Icon: BookOpen, iconClass: 'text-emerald-600 dark:text-emerald-400' }
            : currentMode === 'mistakes'
                ? { label: '错题复习', Icon: AlertTriangle, iconClass: 'text-red-500 dark:text-red-400' }
                : currentMode === 'favorites'
                    ? { label: '收藏夹', Icon: Bookmark, iconClass: 'text-amber-500 dark:text-amber-400' }
                    : { label: '刷题模式', Icon: Zap, iconClass: 'text-blue-600 dark:text-blue-400' };
        const ModeIcon = modeMeta.Icon;
        const cardTitle = cardBankShortName ? `${cardBankShortName}-${modeMeta.label}` : modeMeta.label;
        const cardNav = (
            <PageNav
                layoutMode="full"
                activeTab="/square"
                onHome={switchSubject}
                navActions={appNavActions}
                back={{ label: '退出练习', onClick: exitToDashboard }}
                title={
                    <span className="flex min-w-0 items-center gap-1.5" title={cardTitle}>
                        <ModeIcon size={15} className={`app-nav-bank-icon shrink-0 ${modeMeta.iconClass}`} aria-hidden="true" />
                        <h1 className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[15px] dark:text-slate-100">{cardTitle}</h1>
                    </span>
                }
                actions={questions.length > 0 ? (
                    <span className="md:hidden px-1.5 text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300" aria-label="当前进度">
                        {currentIndex + 1}/{questions.length}
                    </span>
                ) : null}
            />
        );
        if (!questions.length) return <>{cardNav}<div
            className="h-full pt-[var(--qbank-nav-offset)] flex items-center justify-center text-slate-400">题库为空</div></>;
        const currentQ = currentQuestion;
        if (!currentQ) {
            const isPrivateLoading=Boolean(activePrivateBankProvider);
            return (
                <>
                    {cardNav}
                    <div data-wide-study="quiz" className="h-full flex flex-col md:flex-row bg-slate-100 dark:bg-slate-950">
                        <QuizSidebar
                            questions={questions}
                            currentIndex={currentIndex}
                            answerResults={answerResults}
                            currentMode={currentMode}
                            isQuiz={currentMode !== 'memorize'}
                            onExit={exitToDashboard}
                            onChangeQuestion={changeQuestion}
                            hideTopControls
                        />
                        <div className="flex-1 flex flex-col h-full min-h-0 relative">
                            <div ref={quizScrollRef} data-testid="quiz-question-scroll"
                                className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-[calc(var(--qbank-nav-offset)+1rem)] md:px-8 md:pb-8 md:pt-[calc(var(--qbank-nav-offset)+1.75rem)] lg:px-12 lg:pb-12 lg:pt-[calc(var(--qbank-nav-offset)+2rem)] flex items-start justify-center">
                                <div className="w-full max-w-5xl space-y-6 md:space-y-8">
                                    <div data-testid="private-question-loading" role={privateQuestionError?'alert':'status'}
                                        className="min-h-[55vh] flex flex-col items-center justify-center gap-4 px-4 text-sm text-slate-500">
                                        {privateQuestionError ? (
                                            <>
                                                <p>{privateQuestionError}</p>
                                                <button onClick={()=>setPrivateQuestionRetry(v=>v+1)} className="rounded-xl bg-blue-600 px-4 py-2 text-white">重试</button>
                                                <button onClick={exitToDashboard}>返回题库主页</button>
                                            </>
                                        ) : (
                                            <>
                                                <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500"/>
                                                <span>{isPrivateLoading?'正在从私密题库安全读取当前题目…':'题目索引异常，请返回重试'}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            );
        }
        const isQuiz = currentMode !== 'memorize';
        const showContent = !isQuiz || showExplanation;
        return (
            <>
                {cardNav}
                <div data-wide-study="quiz" className="h-full flex flex-col md:flex-row bg-slate-100 dark:bg-slate-950">
                <QuizSidebar
                    questions={questions}
                    currentIndex={currentIndex}
                    answerResults={answerResults}
                    currentMode={currentMode}
                    isQuiz={isQuiz}
                    onExit={exitToDashboard}
                    onChangeQuestion={changeQuestion}
                    hideTopControls
                />
                <div className="flex-1 flex flex-col h-full min-h-0 relative">
                    <div ref={quizScrollRef} data-testid="quiz-question-scroll"
                        className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-[calc(var(--qbank-nav-offset)+1rem)] md:px-8 md:pb-8 md:pt-[calc(var(--qbank-nav-offset)+1.75rem)] lg:px-12 lg:pb-12 lg:pt-[calc(var(--qbank-nav-offset)+2rem)] flex items-start justify-center">
                        <div className="w-full max-w-5xl space-y-6 md:space-y-8">
                            {activeTrialSubject&&<div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40"><span className="font-semibold text-indigo-700 dark:text-indigo-300">免费试用 · 当前仅开放固定 {activeTrialSubject.trialCount} 题</span><button type="button" onClick={()=>openTrialUnlock({mode:'practice',questionId:currentQ.id})} className="shrink-0 font-bold text-indigo-700 underline dark:text-indigo-300">解锁全部</button></div>}
                            <div data-wide-study-grid className="grid md:grid-cols-3 gap-4 md:gap-6 items-start">
                                <QuizQuestionPanel
                                    currentQ={currentQ}
                                    revisionNotice={hanziRevisionSeen(currentQ.id)?HANZI_CHANGE_BY_ID[currentQ.id]:null}
                                    motionIndex={currentIndex}
                                    onSwipeQuestion={direction=>{const target=currentIndex+direction;if(target>=0&&target<questions.length)changeQuestion(target);}}
                                    isQuiz={isQuiz}
                                    isAnswered={isAnswered}
                                    selectedIndices={selectedIndices}
                                    fillInputs={fillInputs}
                                    isFavorited={effectiveFavoriteIds.has(currentQ.id)}
                                    onToggleFavorite={() => toggleFavorite(currentQ.id)}
                                    isMastered={currentQ.masteryEligible === false ? false : effectiveMasteredIds.has(currentQ.id)}
                                    onToggleMastered={currentQ.masteryEligible === false ? undefined : () => toggleMastered(currentQ.id)}
                                    correctStreak={currentQ.masteryEligible === false ? 0 : (effectiveCorrectStreaks[currentQ.id] || 0)}
                                    masterThreshold={masterThreshold}
                                    onOptionClick={handleOptionClick}
                                    onSubmit={submitAnswer}
                                    onFillInputChange={(i, v) => setFillInputs(prev => {
                                        const n = [...prev];
                                        n[i] = v;
                                        return n;
                                    })}
                                    onFillSubmit={submitFillAnswer}
                                    headerAction={<QuestionCompare disabled={isQuiz&&!isAnswered} key={currentQ.id} current={currentQ} bank={allQuestionBank} privateBankProvider={activePrivateBankProvider} chapterOptions={getSubjectChapterOptions(currentSubject)} brushedIds={effectiveBrushedIds} favoriteIds={effectiveFavoriteIds} onTrialUnlock={activeTrialSubject?openTrialUnlock:undefined} selectedIndices={isQuiz&&isAnswered?selectedIndices:[]} attemptHistory={currentHistory} />}
                                />
                                <QuizNavControls
                                    currentIndex={currentIndex}
                                    total={questions.length}
                                    isQuiz={isQuiz}
                                    onPrev={prevQuestion}
                                    onNext={nextQuestion}
                                    onMemorizeNext={handleMemorizeCheck}
                                    questionType={currentQ.type}
                                    isAnswered={isAnswered}
                                    mobileFooter={quizMobileFooter}
                                    optionCount={currentQ.options?.length||0}
                                    selectedIndices={selectedIndices}
                                    onOptionClick={handleOptionClick}
                                    onSubmit={submitAnswer}
                                />
                            </div>
                            {showContent && (
                                <div className="qbank-reveal"><div className="qbank-reveal-inner">
                                <QuizDiscussionPanel
                                    currentQ={currentQ}
                                    customNotes={customNotes}
                                    commentSectionRef={commentSectionRef}
                                    newComment={newComment}
                                    setNewComment={setNewComment}
                                    submitLocalNote={submitLocalNote}
                                    formatDate={formatDate}
                                />
                                </div></div>
                            )}
                        </div>
                    </div>
                    <div ref={setQuizMobileFooter} data-testid="quiz-mobile-footer" className="md:hidden shrink-0 z-10 empty:hidden"/>
                </div>
            </div>
            </>
        )
    };
    // --- 登录界面 (适配 Cloudflare API) ---
    const renderLoginScreen = () => (
        <LoginScreen
            brushedCount={[...effectiveBrushedIds].filter(activeHanziId).length}
            username={username}
            password={password}
            authLoading={authLoading}
            authError={authError}
            onUsernameChange={setUsername}
            onPasswordChange={setPassword}
            onClose={() => setShowLoginScreen(false)}
            onSubmit={async (e) => {
                e.preventDefault();
                setAuthLoading(true);
                setAuthError(null);
                try {
                    const res = await api.loginWithProgress(username, password);
                    if(res.privacy&&!res.privacy.accepted){privacyRedirect();setAuthLoading(false);return;}
                    lastHeartbeatAtRef.current = Date.now();
                    // 登录成功不代表随附的进度完整。缺失时沿用本地日志，由常规同步恢复。
                    loginProgressRef.current=res.privacy?.cloudSync&&hasCompleteProgress(res.initialProgress)
                        ?{uid:res.user.id,progress:res.initialProgress}:null;
                    if(activeTrialSubject){
                        const merged=mergeBoundTrialProgress(trialProgress,readPrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id),trialProgress?.fingerprints||{});
                        const saved=writePrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id,merged);
                        setTrialProgress(saved);if(JSON.stringify(readPrivateBankTrialProgress(activeTrialSubject.bankId,res.user.id))===JSON.stringify(saved))writePrivateBankTrialProgress(activeTrialSubject.bankId,null,emptyPrivateBankTrialProgress());
                        setShowTrialUnlock(true);
                    }
                    setCurrentUser(res.user);
                    if (res.onlineCount !== undefined) {
                        setOnlineCount(res.onlineCount);
                    }
                    if (res.appVersion) {
                        applyRemoteVersion(res.appVersion);
                    }
                    setShowLoginScreen(false);
                    setAuthLoading(false);
                } catch (err) {
                    setAuthError(err.message || '登录失败');
                    setAuthLoading(false);
                }
            }}
        />
    );
    // No public interaction prefetch after retirement.
    const renderQuestionDetailModal = () => (
        <QuestionDetailModal
            viewingRankQuestion={viewingRankQuestion}
            onClose={() => setViewingRankQuestion(null)}
            isFavorited={viewingRankQuestion ? effectiveFavoriteIds.has(viewingRankQuestion.id) : false}
            onToggleFavorite={() => viewingRankQuestion && toggleFavorite(viewingRankQuestion.id)}
            isMastered={viewingRankQuestion && !nonMasteryQuestionIds.has(viewingRankQuestion.id) ? effectiveMasteredIds.has(viewingRankQuestion.id) : false}
            onToggleMastered={viewingRankQuestion && !nonMasteryQuestionIds.has(viewingRankQuestion.id) ? () => toggleMastered(viewingRankQuestion.id) : undefined}
        />
    );
    // --- 排行榜页面：沿用全局导航，返回键回课程主页 ---
    const renderRankingPage = () => {
        const isPrivateRanking=selectedSubject?.startsWith('private-');
        const isCombinedXigaiRanking=isPrivateRanking&&selectedSubject.slice(8)===SHARED_XIGAI_PRIVATE_BANK_ID;
        const rankingBankShortName = activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name;
        const rankingKind=isCombinedXigaiRanking?'综合':isPrivateRanking?'内部':'全站';
        const rankingTitle = rankingBankShortName ? `${rankingBankShortName}-${rankingKind}易错榜` : (isCombinedXigaiRanking?'习概综合易错榜':isPrivateRanking?'题库内部易错榜':'全站易错榜');
        const rankingRows=isPrivateRanking
            ? wrongQuestionRanking.filter(item=>item?.questionId?.startsWith('PRV-'+selectedSubject.slice(8)+'-Q'))
            : wrongQuestionRanking.filter(item=>item&&getQuestionSubjectId(item.questionId)===selectedSubject);
        return (
            <div className="flex h-full flex-col">
                <PageNav
                    layoutMode="full" activeTab="/square" onHome={switchSubject} navActions={appNavActions}
                    title={
                        <span className="flex min-w-0 items-center gap-1.5" title={rankingTitle}>
                            <Trophy size={15} className="app-nav-bank-icon shrink-0 text-orange-500 dark:text-orange-400" aria-hidden="true" />
                            <h1 className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[15px] dark:text-slate-100">{rankingTitle}</h1>
                        </span>
                    }
                    back={{ label: '返回', onClick: () => runTransition(() => setCurrentMode('dashboard')) }}
                    actions={
                        <IconButton label="刷新榜单" onClick={() => {
                            setWrongQuestionRanking([]);
                            loadWrongQuestionRanking(selectedSubject, true);
                        }}>
                            <RefreshCw size={18} aria-hidden="true"/>
                        </IconButton>
                    }
                />
                <RankingPage
                    wrongQuestionRanking={rankingRows}
                    onOpenQuestion={openRankingQuestion}
                    loading={rankingLoading}
                    error={rankingError}
                    emptyMessage={isCombinedXigaiRanking?'暂时没有易错数据。付费题库与智慧马院免费版的统计会在这里统一展示。':isPrivateRanking?'暂时没有内部易错数据。授权用户开启匿名统计后，答题记录会汇总到这里。':'暂时没有全站易错数据。'}
                    privateBankProvider={isPrivateRanking?activePrivateBankProvider:null}
                />
            </div>
        );
    };
    const renderSubjectSelectionModal = () => {
        if (!selectorModal.open) return null;
        const selectedSet = new Set(selectorModal.selectedValues || []);
        const toggleValue = (value) => {
            setSelectorModal(prev => {
                const current = new Set(prev.selectedValues || []);
                if (prev.allowMulti) {
                    if (current.has(value)) current.delete(value);
                    else current.add(value);
                    return {...prev, selectedValues: Array.from(current)};
                }
                return {...prev, selectedValues: [value]};
            });
        };
        const selectAll = () => {
            setSelectorModal(prev => ({...prev, selectedValues: prev.options.map(o => o.value)}));
        };
        const clearAll = () => setSelectorModal(prev => ({...prev, selectedValues: []}));
        return (
            <div style={{ viewTransitionName: 'modal' }} className="fixed inset-0 z-[120] bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
                <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-card sm:rounded-card shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[82vh] flex flex-col">
                    <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100">{selectorModal.title}</h3>
                        {selectorModal.description && (
                            <p className="text-xs sm:text-sm mt-1 text-slate-500 dark:text-slate-400">{selectorModal.description}</p>
                        )}
                    </div>
                    <div className="px-4 sm:px-5 pt-3 flex items-center justify-between">
                        {selectorModal.allowMulti ? (
                            <div className="flex gap-2">
                                <button onClick={selectAll} className="px-2.5 py-1 text-xs rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400">全选</button>
                                <button onClick={clearAll} className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">清空</button>
                            </div>
                        ) : <div />}
                        <div className="text-xs text-slate-400 dark:text-slate-500">已选 {selectedSet.size}</div>
                    </div>
                    <div className="p-4 sm:p-5 overflow-y-auto space-y-2">
                        {selectorModal.options.map(opt => {
                            const active = selectedSet.has(opt.value);
                            return (
                                <button
                                    key={opt.value}
                                    onClick={() => toggleValue(opt.value)}
                                    className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm font-medium transition ${active ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/30 dark:text-blue-300' : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                    <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                        <button onClick={() => closeSubjectSelectorModal(null)} className="py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold dark:bg-slate-800 dark:text-slate-200">取消</button>
                        <button onClick={() => closeSubjectSelectorModal(Array.from(selectedSet))} className="py-2.5 rounded-xl bg-blue-600 text-white font-semibold disabled:opacity-60" disabled={selectedSet.size === 0}>确定</button>
                    </div>
                </div>
            </div>
        );
    };
    const hasActiveQuizSession = ['quiz', 'memorize', 'mistakes', 'favorites'].includes(currentMode) && questions.length > 0;
    useStudyTimeTracker({user:currentUser,subject:selectedSubject,mode:currentMode,enabled:!!(active&&!inSquare&&hasActiveQuizSession&&currentQuestion&&!activeTrialSubject&&!studyCompletion&&!showLoginScreen&&!showUpdateModal)});
    useStudyTimeSync(currentUser);
    if(!hydrated)return !active ? null : hydrationError ? (
        <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
            <section className="max-w-md text-center space-y-4" role="alert">
                <h1 className="text-xl font-bold">本地学习记录暂时无法读取</h1>
                <p>为防止空记录覆盖原有数据，已暂停答题记录写入和云同步。请勿清除网站数据。</p>
                <button type="button" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold" onClick={()=>setHydrationAttempt(v=>v+1)}>重新读取本地记录</button>
            </section>
        </main>
    ) : (
        <LoadingProgress title="正在恢复本地学习数据" detail={hydrationProgress.detail} progress={hydrationProgress.percent}/>
    );
    const home = active && !inSquare && !(!currentUser && showLoginScreen) && (!selectedSubject && !hasActiveQuizSession ? renderSubjectSelector() : (
        <div className="h-full font-sans text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-950 transition-colors duration-300">
            {!['dashboard','ranking','smart-learning','browse','quiz','memorize','mistakes','favorites'].includes(currentMode) && <PageNav hidden layoutMode="full" />}
            {currentMode === 'dashboard' && renderDashboard()}
            {currentMode === 'smart-learning' && selectedSubject && <SmartLearning
                onInitialQuestionHandled={()=>setTrialLearningResume(null)}
                initialQuestionId={trialLearningResume?.subjectId===selectedSubject?trialLearningResume.questionId:null}
                key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject}
                subject={activeTrialSubject?activeTrialSubject.learningSubject:selectedSubject}
                subjectName={activeTrialSubject?activeTrialSubject.name+' · 免费试用':(currentSubject?.name||selectedSubject)}
                subjectShortName={activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name)}
                bank={allQuestionBank}
                privateBankSummary={activePrivateBankSummary}
                privateBankProvider={activePrivateBankProvider}
                user={activeTrialSubject?trialUser:currentUser}
                wrongIds={effectiveWrongIds}
                masteredIds={effectiveMasteredIds}
                brushedIds={effectiveBrushedIds}
                favoriteIds={effectiveFavoriteIds}
                onToggleFavorite={toggleFavorite}
                chapterOptions={getSubjectChapterOptions(currentSubject)}
                onAttempt={handleLearningAttempt}
                attemptHistory={currentHistory}
                trialMode={!!activeTrialSubject}
                onTrialUnlock={activeTrialSubject?openTrialUnlock:undefined}
                onTrialQuestion={id=>{trialCurrentQuestionIdRef.current=id;}}
                onHome={switchSubject}
                navActions={appNavActions}
                onBack={() => runTransition(() => setCurrentMode('dashboard'))}
            />}
            {currentMode === 'browse' && selectedSubject && (activePrivateBankProvider
                ? <PrivateQuestionBankBrowse key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject} provider={activePrivateBankProvider} subject={selectedSubject} subjectName={currentSubject?.name || selectedSubject} subjectShortName={activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name} user={currentUser} chapterOptions={getSubjectChapterOptions(currentSubject)} favoriteIds={effectiveFavoriteIds} wrongIds={effectiveWrongIds} masteredIds={effectiveMasteredIds} attemptHistory={currentHistory} onToggleFavorite={toggleFavorite} onHome={switchSubject} navActions={appNavActions} onBack={() => runTransition(() => setCurrentMode('dashboard'))} />
                : <QuestionBankBrowse
                    key={String(currentUser?.id ?? 'guest') + ':' + selectedSubject}
                    bank={allQuestionBank}
                    subject={selectedSubject}
                    subjectName={currentSubject?.name || selectedSubject}
                    subjectShortName={activeTrialSubject ? activeTrialSubject.name : (activeQuickBank?.name || currentSubject?.shortName || currentSubject?.name)}
                    user={activeTrialSubject?trialUser:currentUser}
                    favoriteIds={effectiveFavoriteIds}
                    wrongIds={effectiveWrongIds}
                    masteredIds={effectiveMasteredIds}
                    attemptHistory={currentHistory}
                    onToggleFavorite={toggleFavorite}
                    onHome={switchSubject}
                    navActions={appNavActions}
                    topBanner={activeTrialSubject&&<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950/40"><span className="font-semibold text-indigo-700 dark:text-indigo-300">免费试用 · 速览范围为固定 {activeTrialSubject.trialCount} 题</span><button type="button" onClick={()=>openTrialUnlock({mode:'browse'})} className="font-bold text-indigo-700 underline dark:text-indigo-300">解锁完整题库</button></div>}
                    onBack={() => runTransition(() => setCurrentMode('dashboard'))}
                />)}
            {['quiz', 'memorize', 'mistakes', 'favorites'].includes(currentMode) && renderCard()}
            {currentMode === 'ranking' && renderRankingPage()}
            {viewingRankQuestion && renderQuestionDetailModal()}
            {renderSubjectSelectionModal()}
            {activeTrialSubject&&showTrialUnlock&&<PrivateBankTrial
                key={'unlock-'+activeTrialSubject.bankId}
                bank={{...activeTrialSubject,id:'private-'+activeTrialSubject.bankId,privateBank:true,questionCount:activeTrialSubject.fullQuestionCount,trialEnabled:true,trialCount:activeTrialSubject.trialCount}}
                currentUser={currentUser}
                onRequireLogin={()=>setShowLoginScreen(true)}
                onClose={()=>setShowTrialUnlock(false)}
                onUnlock={resumeTrialAfterUnlock}
                unlockOnly
                initialRows={Object.values(activeTrialSubject.questionBank||{}).flat()}
                initialProgress={trialProgress}
                initialContext={trialUnlockContext}
            />}
            <AutoMasterNoticeToast
                notice={autoMasterNotice}
                onDismiss={() => setAutoMasterNotice(null)}
            />
            <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
                <FeatureGuide
                    variant="toast"
                    visible={wrongGuide.visible}
                    title="错题会自动收录"
                    description="答错的题目会进入「错题攻坚」，回到课程主页即可集中复习。"
                    actionLabel="知道了"
                    onAction={wrongGuide.dismiss}
                    onDismiss={wrongGuide.dismiss}
                    testId="guide-wrong"
                />
                <FeatureGuide
                    variant="toast"
                    visible={favoriteGuide.visible}
                    title="收藏的题目可以集中复习"
                    description="收藏会在课程主页的「我的收藏」中统一展示，适合整理考前重点。"
                    actionLabel="知道了"
                    onAction={favoriteGuide.dismiss}
                    onDismiss={favoriteGuide.dismiss}
                    testId="guide-favorite"
                />
            </div>
            {/* API 受限提示 */}
            {apiLimitReached && (
                <div className="fixed bottom-0 left-0 right-0 z-[100] animate-enter">
                    <div className="bg-red-600 text-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
                        <div className="max-w-4xl mx-auto flex items-start md:items-center gap-4">
                            <div className="p-2 bg-white/20 rounded-full shrink-0 animate-pulse"><Zap size={24}
                                                                                                      className="text-white"/>
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-lg flex items-center gap-2">服务受限</h3>
                                <p className="text-red-100 text-sm mt-1 leading-snug">
                                    API 请求过于频繁，云端同步等功能暂时不可用，本地刷题不受影响。
                                </p>
                            </div>
                            <button onClick={() => setApiLimitReached(false)}
                                    className="p-2 hover:bg-white/20 rounded-lg shrink-0"><X size={20}/></button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    ));
    return (
        <>
        {active && !currentUser && showLoginScreen ? renderLoginScreen() : home}
        {visitedSquare && renderBankSquare(inSquare && !(!currentUser && showLoginScreen))}
        <input ref={importInputRef} type="file" accept=".json,application/json" hidden onChange={handleImportProgress} />
        {active&&studyCompletion&&<StudyCompletion summary={studyCompletion} onClose={()=>setStudyCompletion(null)}/>}
        <UpdateNoticeModal
            open={showUpdateModal}
            currentVersion={CURRENT_APP_VERSION}
            remoteVersionInfo={remoteVersionInfo}
            onReload={handleAppRefresh}
            onClose={() => {
                dismissedUpdateVersionRef.current = remoteVersionInfo.version;
                setUpdatePending(false);
            }}
        />
        <PrivateBankInvitePrompt
            currentUser={currentUser}
            loginOpen={!currentUser&&showLoginScreen}
            isHomePage={active && pathname === '/' && currentMode === 'dashboard' && !showLoginScreen}
            onRequireLogin={()=>{
                if(!active)navigate('/?login=1');
                else setShowLoginScreen(true);
            }}
            onUnlockPrivateBank={addPrivateSubject}
        />
        </>
    );
}
export default App;
