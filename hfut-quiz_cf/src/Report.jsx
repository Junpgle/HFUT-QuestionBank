import { PageNav } from './components/layout/AppLayout.jsx';
import {readPrivateSubjectCache,writePrivateSubjectCache,mergePrivateBankSubjects,reconcilePrivateBankSubjects} from './utils/privateBanks.js';
import {listPrivateBankOfflineMetadata} from './utils/privateBankOfflineStorage.js';
import {createPrivateBankWorker} from './utils/privateBankWorkerClient.js';
import {StudyTimeReport} from './components/StudyTimeReport';
import { useStudyTimeSummary } from './utils/studyTime';
import { navigateStudyPage } from './utils/studyNavigation.js';
import { runSharedElementTransition, useSharedModalTransition } from './utils/studyMotion.js';
import {isInnovationBank, loadInnovationBank} from './utils/innovationBank.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import { NAV_MENU_ITEM_CLASS } from './components/layout/NavBar.jsx';
import { PageHeader } from './components/layout/PageHeader';
import { Segmented } from './components/ui/Segmented.jsx';
import { buttonClasses, cn } from './components/ui/styles.js';
import { api } from './api';
import {
  Calendar, CheckCircle, XCircle, Clock, ArrowRight, BookOpen,
  Zap, Eye, X, MessageCircle, RefreshCw
} from 'lucide-react';
import './index.css';
import {
  parseEnglishCultureJson,
  parseMaogaiJson,
  parseHgdmyMaogaiJson
} from './maogaiParser';
import {
  LECTURES,
  MAOGAO_CHAPTERS,
  ENGLISH_CULTURE_CHAPTERS,
  SUBJECTS,
  BANK_CACHE_VERSION,
  getBankCacheKey,
  getBankCacheVersionKey
} from './config/quizConfig';
import { Markdown } from './components/Markdown';
import { formatDate } from './utils/date';
import {parseMicrofilmBank} from './utils/microfilmBank.js';
import {parseCourseQuizBank} from './utils/courseQuizBanks.js';
import {parseSmartAcademyBank} from './utils/smartAcademyBanks.js';
import {parseCommunityBank} from './utils/communityBanks.js';
import { normalizeQuestionId, getQuestionSubjectId, formatDisplayQuestionId } from './utils/questionId';
import { parseCulturalRelicsJson, RELICS_SUBJECT_ID, RELICS_CHAPTERS } from './utils/culturalRelics.js';
import { safeGet, safeSet } from './utils/storage';
import {
  getCachedThread,
  setCachedThread,
  invalidateCachedThread,
  getReportBundleCacheKey,
  invalidateReportBundleCache
} from './utils/threadCache';
import { useLocation, useNavigate } from 'react-router-dom';

const REPORT_BUNDLE_TTL_MS = 3 * 60 * 1000;
const canFallbackPrivateBankOffline=error=>{
  const status=Number(error?.status)||0;
  return !status||status===408||status===425||status===429||status>=500;
};

const safeText = (v) => (typeof v === 'string' ? v : (v ? String(v) : ''));
const safeJsonArray = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string') return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
const isExtraSubject = (subject) => Boolean(subject?.courseQuizBank || subject?.smartAcademySlug || subject?.microfilmBank || subject?.communityBank);
const findQuestionInBank = (bank, normalizedQid) => {
  if (!bank || !normalizedQid) return null;
  for (const rows of Object.values(bank)) {
    const q = Array.isArray(rows) ? rows.find((item) => item.id === normalizedQid) : null;
    if (q) return q;
  }
  return null;
};

const getSubjectBadge = (questionId) => {
  const normId = String(normalizeQuestionId(questionId) || '');
  const subject=SUBJECTS.find(s=>s.id===getQuestionSubjectId(normId));
  if(isExtraSubject(subject))return {label:subject.shortName||subject.name,cls:'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'};
  if (normId.startsWith('RELICS-')) {
    return { label: '文物精品', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300' };
  }
  if (normId.startsWith('ENG-CUL-')) {
    return { label: '英美文化', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' };
  }
  if (normId.startsWith('HGD-MG-')) {
    return { label: '马院毛概', cls: 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400' };
  }
  if (normId.startsWith('MG-')) {
    return { label: '毛概', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400' };
  }
  return { label: '创新创业', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400' };
};

function Report({active=true,user}) {
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const subjectFromSearch = new URLSearchParams(search).get('subject') || '';
  const fromBank = state?.fromBank || (subjectFromSearch ? { id: subjectFromSearch, name: '' } : null);
  const currentUser = user;
  const studyTimeSummary = useStudyTimeSummary(currentUser, active);
  const bankLoadPromisesRef = useRef(new Map());
  const loadedBanksRef = useRef({});
  const privateListChecked = useRef(0);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const [ready, setReady] = useState(false);
  const [refreshingCloud, setRefreshingCloud] = useState(false);
  const [loadingBankIds, setLoadingBankIds] = useState(() => new Set());
  const [bankLoadErrors, setBankLoadErrors] = useState({});
  const [customSubjects, setCustomSubjects] = useState([]);
  const [privateSubjects,setPrivateSubjects]=useState(()=>readPrivateSubjectCache(currentUser?.id));
  const [privateReport,setPrivateReport]=useState(null);
  const [privateReportError,setPrivateReportError]=useState('');
  const [privateReportLoading,setPrivateReportLoading]=useState(false);
  const privateWorker=useRef(null),privateRequest=useRef(0);
  const allSubjects = useMemo(() => [...(currentUser?SUBJECTS:[]), ...customSubjects,...privateSubjects], [currentUser,customSubjects,privateSubjects]);
  useEffect(()=>{
    if(!active || !currentUser?.id || Date.now()-privateListChecked.current<60_000)return;
    let live=true;
    let resolvedFromServer=false;
    const userId=Number(currentUser.id);
    const cached=readPrivateSubjectCache(userId);
    if(cached.length)setPrivateSubjects(cached);
    const offlinePromise=listPrivateBankOfflineMetadata(userId).catch(()=>[]);
    offlinePromise.then(offlineBanks=>{
      if(!live||resolvedFromServer||!offlineBanks.length)return;
      const merged=mergePrivateBankSubjects(cached,offlineBanks);
      if(merged.length)setPrivateSubjects(previous=>resolvedFromServer?previous:mergePrivateBankSubjects(previous,merged));
    });
    api.getPrivateBanks().then(async result=>{
      const offlineBanks=await offlinePromise;
      if(!live||!Array.isArray(result?.banks))return;
      resolvedFromServer=true;
      privateListChecked.current=Date.now();
      const {banks}=reconcilePrivateBankSubjects(result.banks,[...cached,...offlineBanks]);
      setPrivateSubjects(banks);
      writePrivateSubjectCache(userId,banks);
    }).catch(async()=>{
      const offlineBanks=await offlinePromise;
      if(!live||resolvedFromServer)return;
      setPrivateSubjects(mergePrivateBankSubjects(cached,offlineBanks));
    });
    return ()=>{live=false;};
  },[active,currentUser?.id]);
  const [customBanks, setCustomBanks] = useState({});
  const [extraBanks,setExtraBanks]=useState({});

  const [selectedSubject, setSelectedSubject] = useState(() => {
    const hash = window.location.hash;
    const queryIndex = hash.indexOf('?');
    if (queryIndex !== -1) {
      const searchParams = new URLSearchParams(hash.substring(queryIndex));
      const sub = searchParams.get('subject');
      if (sub&&(currentUser||sub.startsWith('custom_'))) return sub;
    }
    return currentUser?'innovation':'';
  });
  useEffect(()=>{if(!currentUser&&!selectedSubject&&customSubjects.length)setSelectedSubject(customSubjects[0].id);},[currentUser,selectedSubject,customSubjects]);
  const [data, setData] = useState(null);

  const [innovationBank, setInnovationBank] = useState({});
  const [maogaiBank, setMaogaiBank] = useState({});
  const [hgdmyMaogaiBank, setHgdmyMaogaiBank] = useState({});
  const [englishCultureBank, setEnglishCultureBank] = useState({});
  const [culturalRelicsBank, setCulturalRelicsBank] = useState({});

  const [selectedDate, setSelectedDate] = useState(null);
  useEffect(()=>{
    if(!active)return;
    const sub=new URLSearchParams(search).get('subject');
    if(sub&&(currentUser||sub.startsWith('custom_'))){setSelectedSubject(sub);setSelectedDate(null);}
  },[active,search]);
  const [viewingQuestion, setViewingQuestion] = useState(null);
  useEffect(()=>{
    privateRequest.current++;privateWorker.current?.dispose();privateWorker.current=null;
    setPrivateReport(null);setPrivateReportError('');setPrivateReportLoading(false);setViewingQuestion(null);
    return ()=>{privateRequest.current++;privateWorker.current?.dispose();privateWorker.current=null;};
  },[selectedSubject,active]);
  const loadPrivateReport=useCallback(async()=>{
    const subject=privateSubjects.find(s=>s.id===selectedSubject);
    if(!subject||privateReportLoading)return;
    const request=++privateRequest.current;
    let worker;
    setPrivateReportError('');setPrivateReportLoading(true);
    try{
      worker=createPrivateBankWorker(subject.bankId);
      privateWorker.current?.dispose();privateWorker.current=worker;
      const session=await worker.createReadSession(currentUser?.id);
      let response=null,summary=null;
      try{
        response=await api.getPrivateBankSession(subject.bankId,{
          sessionId:session.sessionId,
          clientPublicKey:session.clientPublicKey,
          ...(session.deviceId?{deviceId:session.deviceId}:{})
        });
        if(!response){const authError=new Error('登录状态已失效，请联网重新登录');authError.status=401;throw authError;}
      }catch(error){
        if(Number(error?.status)===404)await worker.clearOffline(currentUser?.id).catch(()=>{});
        if(!canFallbackPrivateBankOffline(error))throw error;
        const offline=await worker.loadOffline(currentUser?.id);
        summary=offline.summary;
      }
      if(!summary)summary=await worker.load(response);
      if(request===privateRequest.current)setPrivateReport(summary);
    }catch(error){
      worker?.dispose();
      if(request===privateRequest.current){privateWorker.current=null;setPrivateReportError(error.message||'私有题库详情读取失败');}
    }finally{if(request===privateRequest.current)setPrivateReportLoading(false);}
  },[privateSubjects,selectedSubject,privateReportLoading,currentUser?.id]);
  useEffect(()=>{
    if(!active||!selectedSubject?.startsWith('private-')||!currentUser?.id||privateReport||privateReportLoading||privateReportError)return;
    const hasSubject=privateSubjects.some(s=>s.id===selectedSubject);
    if(hasSubject)loadPrivateReport();
  },[active,selectedSubject,currentUser?.id,privateSubjects,privateReport,privateReportLoading,privateReportError,loadPrivateReport]);

  // 评论与解析相关
  const [userExplanations, setUserExplanations] = useState({});
  const [editingExpId, setEditingExpId] = useState(null);
  const [editingExpContent, setEditingExpContent] = useState('');

  const [localProgress, setLocalProgress] = useState({ history: [], brushedIds: [], masteredIds: [] });

  // 个人中心数据 (我的评论与我的解析)
  const [userComments, setUserComments] = useState([]);
  const [userExplList, setUserExplList] = useState([]);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');

  // UI 状态
  const [showModal, setShowModal] = useState(null); // 'comments' or 'explanations'
  const [commentPage, setCommentPage] = useState(1);
  const [explanationPage, setExplanationPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  useEffect(()=>{if(!active){setShowModal(null);setEditingExpId(null);setEditingCommentId(null);}},[active]);
  const reportModalTransition = useSharedModalTransition();
  const detailModalTransition = useSharedModalTransition();
  const openReportModal = (triggerEl, type) => {
    reportModalTransition.open(triggerEl, () => {
      setShowModal(type);
      if (type === 'comments') setCommentPage(1);
      if (type === 'explanations') setExplanationPage(1);
    });
  };
  const closeReportModal = () => reportModalTransition.close(() => setShowModal(null));
  const closeViewingQuestion = () => detailModalTransition.close(() => setViewingQuestion(null));

  const loadReportBundle = useCallback(async (force = false) => {
    if (!currentUser?.privacy?.cloudSync) return;
    const cacheKey = getReportBundleCacheKey();
    if (!force) {
      try {
        const raw = sessionStorage.getItem(cacheKey);
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && Date.now() - cached.ts < REPORT_BUNDLE_TTL_MS && cached.data) {
            setData(cached.data.progress || null);
            setUserComments(Array.isArray(cached.data.comments) ? cached.data.comments : []);
            setUserExplList(Array.isArray(cached.data.explanations) ? cached.data.explanations : []);
            return;
          }
        }
      } catch {
        // 忽略缓存解析错误
      }
    }

    try {
      const bundle = await api.getReportBundle();
      if (bundle) {
        setData(bundle.progress || null);
        setUserComments(Array.isArray(bundle.comments) ? bundle.comments : []);
        setUserExplList(Array.isArray(bundle.explanations) ? bundle.explanations : []);
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: bundle }));
        } catch {
          // 忽略 sessionStorage 异常
        }
      }
    } catch (e) {
      console.error('Report bundle fetch error', e);
    }
  }, [currentUser]);

  const ensureSubjectBankLoaded = useCallback(async (subjectId, { force = false } = {}) => {
    if (!currentUser || !subjectId || subjectId.startsWith('custom_') || subjectId.startsWith('private-')) {
      return null;
    }
    if (!force && loadedBanksRef.current[subjectId]) {
      return loadedBanksRef.current[subjectId];
    }
    if (!force && bankLoadPromisesRef.current.has(subjectId)) {
      return bankLoadPromisesRef.current.get(subjectId);
    }

    const fetchAndParse = async () => {
      const cacheKey = getBankCacheKey(subjectId);
      const verKey = getBankCacheVersionKey(subjectId);
      const [cached, cachedVer] = await Promise.all([safeGet(cacheKey), safeGet(verKey)]);
      const cacheFresh = Number(cachedVer) === BANK_CACHE_VERSION;

      let bank = null;
      if (subjectId === 'innovation') {
        bank = cacheFresh && isInnovationBank(cached) ? cached : await loadInnovationBank();
        if (mountedRef.current) setInnovationBank(bank);
      } else if (subjectId === 'maogai') {
        if (cacheFresh && cached && Object.keys(cached).length > 0) {
          bank = cached;
        } else {
          const res = await fetch('/maogai_full.json');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          bank = parseMaogaiJson(await res.json());
        }
        if (mountedRef.current) setMaogaiBank(bank);
      } else if (subjectId === 'hgdmy-maogai') {
        if (cacheFresh && cached && Object.keys(cached).length > 0) {
          bank = cached;
        } else {
          const res = await fetch('/hgdmy-maogai.json');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          bank = parseHgdmyMaogaiJson(await res.json());
        }
        if (mountedRef.current) setHgdmyMaogaiBank(bank);
      } else if (subjectId === 'english-culture') {
        if (cacheFresh && cached && Object.keys(cached).length > 0) {
          bank = cached;
        } else {
          const res = await fetch('/english-culture.json');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          bank = parseEnglishCultureJson(await res.json());
        }
        if (mountedRef.current) setEnglishCultureBank(bank);
      } else if (subjectId === RELICS_SUBJECT_ID) {
        if (cacheFresh && cached && Object.keys(cached).length > 0) {
          bank = cached;
        } else {
          const res = await fetch('/cultural-relics.json');
          if (!res.ok) throw new Error('HTTP ' + res.status);
          bank = parseCulturalRelicsJson(await res.json());
        }
        if (mountedRef.current) setCulturalRelicsBank(bank);
      } else {
        const extraSub = SUBJECTS.find((s) => s.id === subjectId && isExtraSubject(s));
        if (!extraSub) return null;
        if (cacheFresh && cached && Object.values(cached).flat().length) {
          bank = cached;
        } else {
          const res = await fetch('/' + extraSub.file + '?revision=' + BANK_CACHE_VERSION);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const raw = await res.json();
          bank = (extraSub.communityBank ? parseCommunityBank : extraSub.microfilmBank ? parseMicrofilmBank : extraSub.courseQuizBank ? parseCourseQuizBank : parseSmartAcademyBank)(raw, extraSub);
        }
        if (mountedRef.current) setExtraBanks((prev) => ({ ...prev, [subjectId]: bank }));
      }

      loadedBanksRef.current[subjectId] = bank;
      await Promise.all([safeSet(cacheKey, bank), safeSet(verKey, BANK_CACHE_VERSION)]);
      if (mountedRef.current) {
        setBankLoadErrors((prev) => {
          if (!prev[subjectId]) return prev;
          const next = { ...prev };
          delete next[subjectId];
          return next;
        });
      }
      return bank;
    };

    if (mountedRef.current) {
      setLoadingBankIds((prev) => {
        if (prev.has(subjectId)) return prev;
        const next = new Set(prev);
        next.add(subjectId);
        return next;
      });
      setBankLoadErrors((prev) => {
        if (!prev[subjectId]) return prev;
        const next = { ...prev };
        delete next[subjectId];
        return next;
      });
    }

    const promise = fetchAndParse()
      .catch((e) => {
        console.warn('题库加载失败', subjectId, e);
        bankLoadPromisesRef.current.delete(subjectId);
        if (mountedRef.current) {
          setBankLoadErrors((prev) => ({ ...prev, [subjectId]: '题库章节数据加载失败，请检查网络后重试' }));
        }
        return null;
      })
      .finally(() => {
        if (mountedRef.current) {
          setLoadingBankIds((prev) => {
            if (!prev.has(subjectId)) return prev;
            const next = new Set(prev);
            next.delete(subjectId);
            return next;
          });
        }
      });

    bankLoadPromisesRef.current.set(subjectId, promise);
    return promise;
  }, [currentUser]);

  useEffect(() => {
    if(!active)return;
    let live=true;
    const init = async () => {
      // 1. 登录用户用 1 次 3 合 1 请求拉取（进度 + 我的评论 + 我的解析）
      const cloudPromise = loadReportBundle(false);

      // 2. 加载自定义学科列表与本地自定义题库
      const loadCustom = async () => {
        try {
          const cSubs = await safeGet('custom_subjects_list', []);
          const validSubs = Array.isArray(cSubs) ? cSubs : [];
          if (live) setCustomSubjects(validSubs);
          const cBanks = {};
          await Promise.all(validSubs.map(async (sub) => {
            try {
              const cachedBank = await safeGet(getBankCacheKey(sub.id));
              if (cachedBank && Object.keys(cachedBank).length > 0) {
                cBanks[sub.id] = cachedBank;
              }
            } catch (e) {
              console.warn('Load custom bank fail', sub.id, e);
            }
          }));
          if (live) setCustomBanks(cBanks);
        } catch (e) {
          console.warn('Load custom subjects fail', e);
        }
      };

      // 3. 加载本地进度
      const loadLocalProgress = async () => {
        try {
          const [localHist, localBrushed, localMastered] = await Promise.all([
            safeGet('app_history', []),
            safeGet('app_brushedIds', []),
            safeGet('app_masteredIds', []),
          ]);
          if (live) setLocalProgress({
            history: Array.isArray(localHist) ? localHist : [],
            brushedIds: Array.isArray(localBrushed) ? localBrushed : [],
            masteredIds: Array.isArray(localMastered) ? localMastered : [],
          });
        } catch (e) {
          console.warn('Load local progress fail', e);
        }
      };

      await Promise.all([cloudPromise, loadCustom(), loadLocalProgress()]);
      if(live)setReady(true);
    };
    init();
    return ()=>{live=false;};
  }, [active, loadReportBundle]);

  // 统一按学科过滤并归一化题目 ID
  const mergedHistory = useMemo(() => {
    const remoteHistory = safeJsonArray(data?.history);

    const local = Array.isArray(localProgress.history) ? localProgress.history : [];
    const map = new Map();

    [...remoteHistory, ...local].forEach((h, idx) => {
      if (!h || !h.timestamp) return;
      const normalizedQid = normalizeQuestionId(h.questionId);
      const key = `${h.timestamp}-${normalizedQid || idx}-${h.action || ''}`;
      if (!map.has(key)) {
        map.set(key, { ...h, questionId: normalizedQid });
      }
    });
    return [...map.values()].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [data, localProgress]);

  const normalizedBrushed = useMemo(() => {
    const remote = safeJsonArray(data?.brushedIds);
    const local = localProgress.brushedIds || [];
    return new Set([...remote, ...local].map(normalizeQuestionId));
  }, [data, localProgress]);

  const studyTimeSubjectIds = useMemo(() => {
    const ids = new Set();
    Object.values(studyTimeSummary?.days || {}).forEach((day) => {
      Object.keys(day?.subjects || {}).forEach((id) => ids.add(id));
    });
    return ids;
  }, [studyTimeSummary]);

  // 只保留确实存在学习记录、学习时长或本人历史贡献的课程。
  const subjectsWithData = useMemo(() => {
    const ids = new Set(studyTimeSubjectIds);
    const addQuestionSubject = (questionId) => {
      const subjectId = getQuestionSubjectId(normalizeQuestionId(questionId));
      if (subjectId) ids.add(subjectId);
    };

    mergedHistory.forEach((record) => addQuestionSubject(record.questionId));
    normalizedBrushed.forEach(addQuestionSubject);
    userComments.forEach((comment) => addQuestionSubject(comment.questionId));
    userExplList.forEach((explanation) => addQuestionSubject(explanation.questionId));

    return allSubjects.filter((subject) => ids.has(subject.id));
  }, [allSubjects, mergedHistory, normalizedBrushed, studyTimeSubjectIds, userComments, userExplList]);

  useEffect(() => {
    if (!active || !ready || !subjectsWithData.length) return;
    if (!subjectsWithData.some((subject) => subject.id === selectedSubject)) {
      setSelectedSubject(subjectsWithData[0].id);
      setSelectedDate(null);
    }
  }, [active, ready, subjectsWithData, selectedSubject]);

  useEffect(() => {
    if (!active || !ready || !currentUser || !selectedSubject) return;
    if (!subjectsWithData.some((subject) => subject.id === selectedSubject)) return;
    ensureSubjectBankLoaded(selectedSubject);
  }, [active, ready, currentUser, selectedSubject, subjectsWithData, ensureSubjectBankLoaded]);

  const matchesSubject = (questionId) => {
    const qid = String(questionId || '');
    if (!currentUser&&(!selectedSubject||!selectedSubject.startsWith('custom_')))return false;
    return getQuestionSubjectId(normalizeQuestionId(qid))===selectedSubject;
  };

  const activeHistory = useMemo(
    () => mergedHistory.filter((h) => matchesSubject(h.questionId)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mergedHistory, selectedSubject]
  );

  const activeBrushed = useMemo(
    () => new Set([...normalizedBrushed].filter((id) => matchesSubject(id))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [normalizedBrushed, selectedSubject]
  );

  // 日期提取
  const dates = useMemo(() => {
    const uniqueDates = new Set();
    activeHistory.forEach((h) => {
      if (h && h.timestamp) {
        uniqueDates.add(new Date(h.timestamp).toLocaleDateString());
      }
    });
    const sortedDates = [...uniqueDates].sort((a, b) => new Date(b) - new Date(a));
    return sortedDates.length ? sortedDates : [new Date().toLocaleDateString()];
  }, [activeHistory]);

  // 保证选中的日期一定在可用日期列表中
  useEffect(() => {
    if (active && dates.length > 0 && (!selectedDate || !dates.includes(selectedDate))) {
      const timer = setTimeout(() => {
        setSelectedDate(dates[0]);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [active, dates, selectedDate]);

  const dailyRecords = useMemo(() => {
    if (!selectedDate) return [];
    return activeHistory
      .filter((h) => new Date(h.timestamp).toLocaleDateString() === selectedDate)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .map((h) => ({ ...h, questionTitle: safeText(h.questionTitle), userAnswer: safeText(h.userAnswer) }));
  }, [activeHistory, selectedDate]);

  const dailyStats = useMemo(() => {
    const total = dailyRecords.filter((h) => h.action === 'answer').length;
    const correct = dailyRecords.filter((h) => h.action === 'answer' && h.isCorrect).length;
    const mastered = new Set(dailyRecords.filter((h) => h.isCorrect).map((h) => h.questionId)).size;
    return { total, correct, rate: total ? Math.round((correct / total) * 100) : 0, mastered };
  }, [dailyRecords]);

  // 跨学科全局题目智能查找器
  const getQuestionDetails = (qid) => {
    if (!qid) return null;
    const normalizedQid = String(normalizeQuestionId(qid));
    if (normalizedQid.startsWith('custom_')) {
      for (const subId in customBanks) {
        if (normalizedQid.startsWith(subId)) {
          const bank = customBanks[subId];
          for (const chId in bank) {
            const q = bank[chId]?.find((i) => i.id === normalizedQid);
            if (q) return q;
          }
        }
      }
    } else if (normalizedQid.startsWith('CQL-')||normalizedQid.startsWith('MICROFILM-')||normalizedQid.startsWith('COMM-')||SUBJECTS.some(s=>s.smartAcademySlug&&s.id===getQuestionSubjectId(normalizedQid))) {
      const bank=extraBanks[getQuestionSubjectId(normalizedQid)]||{};
      for(const rows of Object.values(bank)){const q=rows.find(i=>i.id===normalizedQid);if(q)return q;}
    } else if (normalizedQid.startsWith('RELICS-')) {
      for (const chId in culturalRelicsBank) {
        const q = culturalRelicsBank[chId]?.find((i) => i.id === normalizedQid);
        if (q) return q;
      }
    } else if (normalizedQid.startsWith('ENG-CUL-')) {
      for (const chId in englishCultureBank) {
        const q = englishCultureBank[chId]?.find((i) => i.id === normalizedQid);
        if (q) return q;
      }
    } else if (normalizedQid.startsWith('HGD-MG-') || normalizedQid.startsWith('HGD-MG')) {
      for (const chId in hgdmyMaogaiBank) {
        const q = hgdmyMaogaiBank[chId]?.find((i) => i.id === normalizedQid);
        if (q) return q;
      }
    } else if (normalizedQid.startsWith('MG-')) {
      for (const chId in maogaiBank) {
        const q = maogaiBank[chId]?.find((i) => i.id === normalizedQid);
        if (q) return q;
      }
    } else {
      for (const lid in innovationBank) {
        const q = innovationBank[lid]?.find((i) => i.id === normalizedQid);
        if (q) return q;
      }
    }
    return null;
  };

  // eslint-disable-next-line no-unused-vars
  const loadQuestionExplanations = async (questionId) => {
    if (!questionId || String(questionId).startsWith('custom_')) return;
    if (userExplanations[questionId]) return;

    const cachedThread = getCachedThread(questionId);
    if (cachedThread && Array.isArray(cachedThread.explanations)) {
      setUserExplanations((prev) => ({ ...prev, [questionId]: cachedThread.explanations }));
      return;
    }

    try {
      const list = await api.getExplanations(questionId);
      const safeList = Array.isArray(list) ? list : [];
      setUserExplanations((prev) => ({ ...prev, [questionId]: safeList }));
      const existing = cachedThread || { comments: [], explanations: [] };
      setCachedThread(questionId, { ...existing, explanations: safeList });
    } catch (e) {
      console.warn('load explanations fail', e);
    }
  };

  const handleUpdateExp = async (questionId) => {
    const trimmed = editingExpContent.trim();
    if (!editingExpId || !trimmed) return;
    const targetId = editingExpId;
    try {
      await api.request(`/explanations/${targetId}`, 'PUT', { content: trimmed });
      setEditingExpId(null);
      setEditingExpContent('');
      setUserExplanations((prev) => {
        const nextList = (prev[questionId] || []).map((e) => (e.id === targetId ? { ...e, content: trimmed } : e));
        const cached = getCachedThread(questionId) || { comments: [], explanations: [] };
        setCachedThread(questionId, { ...cached, explanations: nextList });
        return { ...prev, [questionId]: nextList };
      });
      setUserExplList((prev) => prev.map((e) => (e.id === targetId ? { ...e, content: trimmed } : e)));
      invalidateReportBundleCache();
    } catch (e) {
      alert('更新解析失败: ' + e.message);
    }
  };

  const invalidateQuestionCaches = (rawQid) => {
    invalidateReportBundleCache();
    if (!rawQid) return;
    const normQid = normalizeQuestionId(rawQid);
    invalidateCachedThread(rawQid);
    if (normQid && normQid !== rawQid) invalidateCachedThread(normQid);
    setUserExplanations((prev) => {
      if (!prev[rawQid] && (!normQid || !prev[normQid])) return prev;
      const next = { ...prev };
      delete next[rawQid];
      if (normQid) delete next[normQid];
      return next;
    });
  };

  // eslint-disable-next-line no-unused-vars
  const handleUpdateComment = async (commentId) => {
    const trimmed = editingCommentContent.trim();
    if (!editingCommentId || !trimmed) return;
    const target = userComments.find((c) => c.id === commentId);
    try {
      await api.request(`/comments/${commentId}`, 'PUT', { content: trimmed });
      setEditingCommentId(null);
      setEditingCommentContent('');
      setUserComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, content: trimmed } : c)));
      invalidateQuestionCaches(target?.questionId);
    } catch (e) {
      alert('更新评论失败: ' + e.message);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleDeleteComment = async (commentId) => {
    if (!confirm('确定删除此评论吗？')) return;
    const target = userComments.find((c) => c.id === commentId);
    try {
      await api.request(`/comments/${commentId}`, 'DELETE');
      setUserComments((prev) => prev.filter((c) => c.id !== commentId));
      invalidateQuestionCaches(target?.questionId);
    } catch (e) {
      alert('删除失败: ' + e.message);
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleDeleteExplanation = async (explanationId) => {
    if (!confirm('确定删除此解析吗？')) return;
    const target = userExplList.find((e) => e.id === explanationId);
    try {
      await api.request(`/explanations/${explanationId}`, 'DELETE');
      setUserExplList((prev) => prev.filter((e) => e.id !== explanationId));
      invalidateQuestionCaches(target?.questionId);
    } catch (e) {
      alert('删除失败: ' + e.message);
    }
  };

  const openQuestion = async (qid, triggerEl = null, { closeListModal = false } = {}) => {
    const normalized = normalizeQuestionId(qid);
    let q;
    if(String(normalized).startsWith('PRV-')){
      if(!privateReport||!privateWorker.current){alert('请先加载私有题库章节与题目详情');return;}
      const request=privateRequest.current;
      try{q=await privateWorker.current.getQuestion(normalized);}catch(error){if(request===privateRequest.current)alert(error.message);return;}
      if(request!==privateRequest.current)return;
    }else{
      q=getQuestionDetails(normalized);
      if(!q&&currentUser){
        const targetSubjectId=getQuestionSubjectId(normalized);
        const loadedBank=await ensureSubjectBankLoaded(targetSubjectId);
        if(loadedBank)q=findQuestionInBank(loadedBank,normalized);
      }
    }
    if (!q) {
      alert('题库中未找到该题（当前可能尚未加载完整）');
      return;
    }
    const formatted = {
      ...q,
      question: safeText(q.question),
      explanation: safeText(q.explanation),
      options: Array.isArray(q.options) ? q.options.map(safeText) : [],
      rawAnswer: Array.isArray(q.rawAnswer) ? q.rawAnswer : [],
    };
    if (closeListModal) {
      detailModalTransition.triggerRef.current = reportModalTransition.triggerRef.current;
      reportModalTransition.triggerRef.current = null;
      runSharedElementTransition({
        update: () => {
          setShowModal(null);
          setViewingQuestion(formatted);
        },
      });
    } else {
      detailModalTransition.open(triggerEl, () => setViewingQuestion(formatted));
    }

  };

  // eslint-disable-next-line no-unused-vars
  const renderUserExps = (questionId) => {
    const list = userExplanations[questionId];
    if (!list || !list.length) return null;
    return (
      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-3 dark:bg-slate-900/60 dark:border-slate-800">
        <div className="text-xs font-semibold text-slate-600 flex items-center gap-2 dark:text-slate-300">
          <BookOpen size={14} /> 用户提供的解析
        </div>
        {list.map((exp) => {
          const isOwner = currentUser && exp.authorId === currentUser.id;
          const isEditing = editingExpId === exp.id;
          return (
            <div key={exp.id} className="bg-white border border-slate-100 p-3 rounded-lg space-y-2 dark:bg-slate-900 dark:border-slate-800">
              <div className="text-xs text-slate-500 flex items-center justify-between dark:text-slate-400">
                <span>{exp.author} · {formatDate(exp.createdAt)}</span>
                {isOwner && !isEditing && (
                  <button
                    onClick={() => {
                      setEditingExpId(exp.id);
                      setEditingExpContent(exp.content);
                    }}
                    className="text-blue-600 text-xs dark:text-blue-400"
                  >
                    编辑
                  </button>
                )}
              </div>
              {isEditing ? (
                <div className="space-y-2">
                  <textarea value={editingExpContent} onChange={(e) => setEditingExpContent(e.target.value)} rows={3} className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm dark:bg-slate-950 dark:border-slate-700 dark:text-slate-200" />
                  <div className="flex justify-end gap-2 text-xs">
                    <button onClick={() => handleUpdateExp(questionId)} className="px-3 py-1 bg-blue-600 text-white rounded-lg">保存</button>
                    <button onClick={() => { setEditingExpId(null); setEditingExpContent(''); }} className="px-3 py-1 bg-slate-200 text-slate-700 rounded-lg dark:bg-slate-800 dark:text-slate-300">取消</button>
                  </div>
                </div>
              ) : (
                <>
                  <Markdown content={exp.content} />
                  <div className="text-xs text-amber-600 dark:text-amber-400">👍 {exp.votes || 0}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderMyCommentsSection = () => (
    <button
      type="button"
      onClick={(e) => {
        if (!currentUser) {
          alert('请登录后查看您的云端评论');
          return;
        }
        if (!currentUser.privacy?.cloudSync) {
          alert('请开启云同步后查看您的历史评论');
          return;
        }
        openReportModal(e.currentTarget, 'comments');
      }}
      className="glass-card rounded-2xl p-6 w-full hover:shadow-lg transition-shadow bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageCircle size={24} className="text-blue-600 dark:text-blue-400" />
          <div className="text-left">
            <div className="font-bold text-slate-800 dark:text-slate-200">我的评论</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              {!currentUser ? '登录后查看' : currentUser.privacy?.cloudSync ? `共 ${userComments.length} 条` : '开启云同步后查看'}
            </div>
          </div>
        </div>
        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
          {currentUser?.privacy?.cloudSync ? userComments.length : '-'}
        </div>
      </div>
    </button>
  );

  const renderMyExplanationsSection = () => (
    <button
      type="button"
      onClick={(e) => {
        if (!currentUser) {
          alert('请登录后查看您的云端解析');
          return;
        }
        if (!currentUser.privacy?.cloudSync) {
          alert('请开启云同步后查看您的历史解析');
          return;
        }
        openReportModal(e.currentTarget, 'explanations');
      }}
      className="glass-card rounded-2xl p-6 w-full hover:shadow-lg transition-shadow bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap size={24} className="text-yellow-600 dark:text-amber-500" />
          <div className="text-left">
            <div className="font-bold text-slate-800 dark:text-slate-200">我的解析</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">
              {!currentUser ? '登录后查看' : currentUser.privacy?.cloudSync ? `共 ${userExplList.length} 条` : '开启云同步后查看'}
            </div>
          </div>
        </div>
        <div className="text-2xl font-bold text-yellow-600 dark:text-amber-500">
          {currentUser?.privacy?.cloudSync ? userExplList.length : '-'}
        </div>
      </div>
    </button>
  );

  const renderCommentsModal = () => {
    const paginatedComments = userComments.slice((commentPage - 1) * ITEMS_PER_PAGE, commentPage * ITEMS_PER_PAGE);
    const totalPages = Math.ceil(userComments.length / ITEMS_PER_PAGE);

    return (
      <div style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={closeReportModal}>
        <div style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white rounded-2xl w-full max-w-5xl max-h-[80vh] shadow-2xl flex flex-col dark:bg-slate-900 dark:border dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-bold text-slate-800 flex items-center gap-2 dark:text-slate-100"><MessageCircle size={20} className="text-blue-600 dark:text-blue-400" />我的评论</h2>
            <button onClick={closeReportModal} type="button" aria-label="关闭" className="-m-1.5 p-2.5 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-slate-800 dark:text-slate-400"><X size={20} aria-hidden="true" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {userComments.length === 0 ? <p className="text-center text-slate-400 dark:text-slate-500">暂无评论</p> : paginatedComments.map((comment) => {
              const normId = normalizeQuestionId(comment.questionId);
              const badge = getSubjectBadge(normId);
              return (
                <div key={comment.id} className="bg-slate-50 border border-slate-200 p-4 rounded-lg space-y-2 dark:bg-slate-950 dark:border-slate-800">
                  <div className="flex justify-between gap-3">
                    <p className="min-w-0 text-sm font-medium text-slate-700 cursor-pointer hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400" onClick={(e) => openQuestion(comment.questionId, e.currentTarget, { closeListModal: true })}>
                      <span className={`px-1.5 py-0.5 rounded text-xs mr-2 font-bold ${badge.cls}`}>{badge.label}</span>
                      ID: {formatDisplayQuestionId(normId)}
                    </p>
                    <span className="shrink-0 text-xs text-amber-600 dark:text-amber-500">👍 {comment.likes || 0}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{comment.content}</p>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{formatDate(comment.createdAt)}</div>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="flex justify-between p-6 border-t border-slate-200 dark:border-slate-800">
              <button onClick={() => setCommentPage((p) => Math.max(1, p - 1))} disabled={commentPage === 1} className="text-sm disabled:opacity-50 dark:text-slate-400 dark:disabled:opacity-20">上一页</button>
              <span className="text-sm dark:text-slate-300">{commentPage} / {totalPages}</span>
              <button onClick={() => setCommentPage((p) => Math.min(totalPages, p + 1))} disabled={commentPage === totalPages} className="text-sm disabled:opacity-50 dark:text-slate-400 dark:disabled:opacity-20">下一页</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderExplanationsModal = () => {
    const paginated = userExplList.slice((explanationPage - 1) * ITEMS_PER_PAGE, explanationPage * ITEMS_PER_PAGE);
    const totalPages = Math.ceil(userExplList.length / ITEMS_PER_PAGE);

    return (
      <div style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={closeReportModal}>
        <div style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white rounded-2xl w-full max-w-5xl max-h-[80vh] shadow-2xl flex flex-col dark:bg-slate-900 dark:border dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-bold text-slate-800 flex items-center gap-2 dark:text-slate-100"><Zap size={20} className="text-yellow-600 dark:text-amber-500" />我的解析</h2>
            <button onClick={closeReportModal} type="button" aria-label="关闭" className="-m-1.5 p-2.5 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-slate-800 dark:text-slate-400"><X size={20} aria-hidden="true" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {userExplList.length === 0 ? <p className="text-center text-slate-400 dark:text-slate-500">暂无解析</p> : paginated.map((exp) => {
              const normId = normalizeQuestionId(exp.questionId);
              const badge = getSubjectBadge(normId);
              return (
                <div key={exp.id} className="bg-blue-50 border border-blue-200 p-4 rounded-lg space-y-2 dark:bg-blue-950/20 dark:border-blue-900/30">
                  <div className="flex justify-between gap-3">
                    <p className="min-w-0 text-sm font-medium text-blue-900 cursor-pointer hover:text-blue-600 dark:text-blue-300 dark:hover:text-blue-400" onClick={(e) => openQuestion(exp.questionId, e.currentTarget, { closeListModal: true })}>
                      <span className={`px-1.5 py-0.5 rounded text-xs mr-2 font-bold ${badge.cls}`}>{badge.label}</span>
                      ID: {formatDisplayQuestionId(normId)}
                    </p>
                    <span className="shrink-0 text-xs text-amber-600 dark:text-amber-500">👍 {exp.votes || 0}</span>
                  </div>
                  <div className="text-sm text-blue-900 dark:text-blue-200"><Markdown content={exp.content} /></div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">{formatDate(exp.createdAt)}</div>
                </div>
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="flex justify-between p-6 border-t border-slate-200 dark:border-slate-800">
              <button onClick={() => setExplanationPage((p) => Math.max(1, p - 1))} disabled={explanationPage === 1} className="text-sm disabled:opacity-50 dark:text-slate-400 dark:disabled:opacity-20">上一页</button>
              <span className="text-sm dark:text-slate-300">{explanationPage} / {totalPages}</span>
              <button onClick={() => setExplanationPage((p) => Math.min(totalPages, p + 1))} disabled={explanationPage === totalPages} className="text-sm disabled:opacity-50 dark:text-slate-400 dark:disabled:opacity-20">下一页</button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const privateChapterById = useMemo(
    () => new Map((privateReport?.questions || []).map((item) => [item.id, Number(item.lectureId)])),
    [privateReport]
  );

  if (!active) return null;
  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
        <div className="flex items-center gap-2 text-slate-500 text-sm dark:text-slate-400"><RefreshCw className="animate-spin" size={16} /> 正在同步数据...</div>
      </div>
    );
  }

  const currentSubjectObj = subjectsWithData.find((sub) => sub.id === selectedSubject);

  const activeBank = selectedSubject?.startsWith('private-')?{}:isExtraSubject(currentSubjectObj) ? (extraBanks[selectedSubject]||{}) : selectedSubject && selectedSubject.startsWith('custom_')
    ? (customBanks[selectedSubject] || {})
    : (selectedSubject === 'maogai' ? maogaiBank : selectedSubject === 'hgdmy-maogai' ? hgdmyMaogaiBank : selectedSubject === 'english-culture' ? englishCultureBank : selectedSubject === RELICS_SUBJECT_ID ? culturalRelicsBank : innovationBank);

  const activeChapters = selectedSubject?.startsWith('private-')?(privateReport?.chapters||[]):isExtraSubject(currentSubjectObj) ? (currentSubjectObj.lectures||[]) : selectedSubject && selectedSubject.startsWith('custom_')
    ? (currentSubjectObj?.lectures || [])
    : (selectedSubject === 'maogai' ? MAOGAO_CHAPTERS : selectedSubject === 'hgdmy-maogai' ? [{ id: 1, name: '全部题目' }] : selectedSubject === 'english-culture' ? ENGLISH_CULTURE_CHAPTERS : selectedSubject === RELICS_SUBJECT_ID ? RELICS_CHAPTERS : LECTURES);

  return (
    <AppShell>
      <PageNav
        back={fromBank ? {
          label: fromBank.name ? `返回${fromBank.name}` : '返回题库',
          onClick: () => navigateStudyPage(navigate, '/', { state: { restoreSubjectId: fromBank.id } }),
        } : undefined}
        settingsItems={({ close }) => currentUser?.privacy?.cloudSync ? (
        <button
          type="button"
          role="menuitem"
          disabled={refreshingCloud}
          aria-busy={refreshingCloud}
          onClick={async () => {
            if (refreshingCloud) return;
            close();
            setRefreshingCloud(true);
            try {
              await loadReportBundle(true);
            } finally {
              setRefreshingCloud(false);
            }
          }}
          className={NAV_MENU_ITEM_CLASS}
        >
          <RefreshCw size={16} aria-hidden="true" className={refreshingCloud ? 'animate-spin text-blue-500' : undefined} />
          <span>{refreshingCloud ? '正在刷新云端数据…' : '刷新云端数据'}</span>
        </button>
      ) : null} />
      <main data-qbank-page-vt style={{ viewTransitionName: 'card-report' }} className="flex-1">
        <PageHeader title="学习数据报表" />
        <div className="app-container grid flex-1 content-start gap-5 pb-10 lg:grid-cols-12">
          <aside className="flex min-w-0 flex-col gap-3 lg:col-span-4 lg:self-start">
            <StudyTimeReport user={currentUser} subjects={allSubjects}/>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {renderMyCommentsSection()}
              {renderMyExplanationsSection()}
            </div>
            {currentUser && (userComments.length > 0 || userExplList.length > 0) && (
              <button type="button" className={buttonClasses('secondary', 'md', 'self-start')} onClick={() => {
                const data = { comments: userComments, explanations: userExplList };
                const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
                const a = document.createElement('a'); a.href = url; a.download = 'qbank-my-historical-contributions.json'; a.click(); URL.revokeObjectURL(url);
              }}>下载我的历史贡献（仅本人）</button>
            )}
          </aside>
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-8">
            {subjectsWithData.length > 0 ? (
              <>
            {/* 学科切换 */}
            <Segmented scrollable label="学科" value={selectedSubject} onChange={(id) => { setSelectedSubject(id); setSelectedDate(null); }}
              options={subjectsWithData.map((sub) => ({ value: sub.id, label: sub.shortName || sub.name, icon: <span aria-hidden="true">{sub.icon}</span> }))}/>

            {/* 日期选择器 */}
            <div className="space-y-2">
              <div className="px-0.5 text-[0.8125rem] font-medium text-slate-600 dark:text-slate-400">选择学习记录日期 ({dates.length} 天)</div>
              <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <div className="flex w-max gap-2">
                  {dates.map((d) => (
                    <button key={d} type="button" aria-pressed={selectedDate === d} onClick={() => setSelectedDate(d)}
                      className={cn('qb-press inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-semibold', selectedDate === d ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>
                      {d === new Date().toLocaleDateString() ? '今天' : d.split('/')[1] + '.' + d.split('/')[2]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 核心统计 */}
            <section className="rounded-card border border-slate-200/90 bg-white p-5 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                <Calendar size={18} aria-hidden="true" className="text-blue-600 dark:text-blue-400" />
                <span>{selectedDate} · {currentSubjectObj?.shortName || currentSubjectObj?.name || '未知学科'} 概览</span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div><div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">刷题量</div><div className="text-3xl font-bold leading-10 tabular-nums text-slate-950 dark:text-slate-50">{dailyStats.total}</div></div>
                <div><div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">正确率</div><div className="text-3xl font-bold leading-10 tabular-nums text-slate-950 dark:text-slate-50">{dailyStats.rate}%</div></div>
                <div><div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">新掌握</div><div className="text-3xl font-bold leading-10 tabular-nums text-slate-950 dark:text-slate-50">{dailyStats.mastered}</div></div>
              </div>
            </section>

            {/* 章节进度 */}
            <section>
              <h2 className="mb-3 px-0.5 text-sm font-semibold text-slate-700 dark:text-slate-200">{currentSubjectObj?.shortName || currentSubjectObj?.name || '未知学科'} 章节统计</h2>
              {selectedSubject?.startsWith('private-') && privateReportLoading && (
                <p className="mb-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <RefreshCw size={14} className="animate-spin" aria-hidden="true" /> 正在安全读取私有题库章节信息…
                </p>
              )}
              {selectedSubject?.startsWith('private-') && privateReportError && (
                <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>{privateReportError}</span>
                  <button type="button" onClick={loadPrivateReport} className="font-semibold underline">重试</button>
                </div>
              )}
              {!selectedSubject?.startsWith('private-') && loadingBankIds.has(selectedSubject) && (
                <p className="mb-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <RefreshCw size={14} className="animate-spin" aria-hidden="true" /> 正在加载当前学科章节题库…
                </p>
              )}
              {!selectedSubject?.startsWith('private-') && bankLoadErrors[selectedSubject] && (
                <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>{bankLoadErrors[selectedSubject]}</span>
                  <button type="button" onClick={() => ensureSubjectBankLoaded(selectedSubject, { force: true })} className="font-semibold underline">重试</button>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeChapters.map((l) => {
                  const isPrivateSubject = Boolean(selectedSubject?.startsWith('private-'));
                  const total = isPrivateSubject ? (Number(l.count) || 0) : (activeBank[l.id]?.length || 0);
                  const done = [...activeBrushed].filter((id) => {
                    if (isPrivateSubject) {
                      return privateChapterById.get(id) === Number(l.id);
                    }
                    if (isExtraSubject(currentSubjectObj) || selectedSubject?.startsWith('custom_')) {
                      const qDetails = getQuestionDetails(id);
                      return qDetails && qDetails.category === l.name;
                    }
                    if (selectedSubject === 'maogai' || selectedSubject === 'english-culture' || selectedSubject === RELICS_SUBJECT_ID) {
                      const qDetails = getQuestionDetails(id);
                      return qDetails && qDetails.category === l.name;
                    }
                    if (selectedSubject === 'hgdmy-maogai') {
                      return id.startsWith('HGD-MG-') || id.startsWith('HGD-MG');
                    }
                    return l.id === 99 ? id.startsWith('OLD-') : id.startsWith(`L${l.id}-`);
                  }).length;
                  const pct = total ? Math.round((done / total) * 100) : 0;
                  return (
                    <div key={l.id} className="flex items-center justify-between gap-4 rounded-card border border-slate-200/90 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{safeText(l.name.includes('：') ? l.name.split('：')[1] : l.name)}</div>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-blue-600/15 dark:bg-blue-400/20">
                          <div className="h-full rounded-full bg-blue-600 transition-[width] duration-500 dark:bg-blue-400" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-lg font-bold leading-6 tabular-nums text-slate-800 dark:text-slate-100">{pct}%</div>
                        <div className="text-xs tabular-nums text-slate-600 dark:text-slate-400">{done}/{total}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 详细记录列表 */}
            <section className="rounded-card border border-slate-200/90 bg-white p-4 shadow-card sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100"><Clock size={18} aria-hidden="true" className="text-blue-600 dark:text-blue-400" /> 详细做题记录</h2>
              <div className="space-y-1">
                {dailyRecords.length === 0 ? <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">本日暂无记录</p> : dailyRecords.map((h) => (
                  <button key={h.id} type="button" onClick={(e) => openQuestion(h.questionId, e.currentTarget)}
                    className="qb-press flex w-full gap-3 rounded-xl border-b border-slate-100 px-2 py-2.5 text-left last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60">
                    <span className={cn('mt-0.5 shrink-0', h.isCorrect ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400')}>
                      {h.action === 'memorize' ? <Eye size={18} aria-hidden="true" className="text-purple-500 dark:text-purple-400" /> : (h.isCorrect ? <CheckCircle size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-6 text-slate-800 line-clamp-2 dark:text-slate-200">{safeText(h.questionTitle)}</span>
                      <span className="mt-1 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        {h.action === 'answer' && <span className={cn('rounded border px-1.5 py-0.5', h.isCorrect ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-900/30 dark:bg-green-950/20 dark:text-green-400' : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400')}>选 {safeText(h.userAnswer)}</span>}
                        {h.action === 'memorize' && <span className="rounded border border-purple-100 bg-purple-50 px-1.5 py-0.5 text-purple-700 dark:border-purple-900/30 dark:bg-purple-950/20 dark:text-purple-400">背题模式</span>}
                        <span className="ml-auto">{formatDate(h.timestamp).split(' ')[1]}</span>
                      </span>
                    </span>
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0 self-center text-slate-400" />
                  </button>
                ))}
              </div>
            </section>
              </>
            ) : (
              <section className="rounded-card border border-slate-200/90 bg-white p-6 text-center text-sm text-slate-500 shadow-card dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                暂无课程学习数据。完成答题或产生学习时长后，对应课程会显示在这里。
              </section>
            )}
          </div>
        </div>
      </main>
      {showModal === 'comments' && renderCommentsModal()}
      {showModal === 'explanations' && renderExplanationsModal()}
      {viewingQuestion && (
        <div style={{ viewTransitionName: 'modal-backdrop' }} className="qbank-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={closeViewingQuestion}>
          <div style={{ viewTransitionName: 'modal' }} className="qbank-modal-panel bg-white w-full max-w-7xl max-h-[90vh] overflow-y-auto rounded-card p-6 shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <span className="text-xs px-2 py-1 bg-slate-100 text-slate-500 rounded dark:bg-slate-800 dark:text-slate-400">{formatDisplayQuestionId(viewingQuestion.id)}</span>
              <button onClick={closeViewingQuestion} type="button" aria-label="关闭" className="-m-1.5 p-2.5 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-slate-800 dark:text-slate-400"><X size={20} aria-hidden="true" /></button>
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-6 dark:text-slate-100">{safeText(viewingQuestion.question)}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                {viewingQuestion.options.map((opt, i) => {
                  const isCorrect = viewingQuestion.rawAnswer.includes(i);
                  return (
                    <div key={i} className={`p-3 rounded-xl border text-sm flex gap-3 ${isCorrect ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-950/20 dark:border-green-900/40 dark:text-green-200' : 'bg-white border-slate-100 text-slate-600 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-300'}`}>
                      <span className={`font-bold ${isCorrect ? 'text-green-600 dark:text-green-400' : 'text-slate-400 dark:text-slate-500'}`}>{String.fromCharCode(65 + i)}.</span>
                      <span>{safeText(opt)}</span>
                      {isCorrect && <CheckCircle size={16} className="ml-auto text-green-600 dark:text-green-400" />}
                    </div>
                  );
                })}
              </div>
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/30">
                  <div className="flex items-center gap-2 mb-2 text-blue-900 font-bold text-sm dark:text-blue-300"><Zap size={16} /> 解析</div>
                  <Markdown content={safeText(viewingQuestion.explanation)} />
                </div>

              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default Report;
