import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {trialFingerprints} from '../utils/privateBankTrialProgress.js';
import SmartLearning from './SmartLearning.jsx';
import {PrivateBankUnlockGate} from './PrivateBankUnlockGate.jsx';
import {QuestionCompare} from './QuestionCompare.jsx';
import {DashboardSearchPanel} from './DashboardSearchPanel.jsx';
import {LockKeyhole,X,ChevronLeft,ChevronRight} from 'lucide-react';
import {api} from '../api.js';
import {QuizQuestionPanel} from './QuizQuestionPanel.jsx';
import {Markdown} from './Markdown';
import {parsePrivateBank} from '../utils/privateBanks.js';
import {answerTexts,recommendRelatedQuestions,defaultSearchFilters,searchQuestionBank} from '../utils/questionSearch';
import {gradeFill,parseFillAnswer} from '../utils/fillAnswer';

const button='inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700';
const primary='min-h-10 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50';
const progressKey=(bankId,uid)=>'qbank-private-trial-progress:'+bankId+':'+String(uid??'guest');
function readProgress(bankId,uid){
  try{const raw=JSON.parse(localStorage.getItem(progressKey(bankId,uid))||'{}');return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};}catch{return {};}
}
function writeProgress(bankId,uid,value){try{localStorage.setItem(progressKey(bankId,uid),JSON.stringify(value));}catch{/* local storage may be unavailable */}}
export function PrivateBankTrial({bank,currentUser,onRequireLogin,onClose,onUnlock,onTrialProgress}){
  const dialog=useRef(null),unlockRef=useRef(null);
  const uid=currentUser?.id;
  const [rows,setRows]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const [code,setCode]=useState(''),[redeeming,setRedeeming]=useState(false);
  const [mode,setMode]=useState('practice'),[keyword,setKeyword]=useState(''),[index,setIndex]=useState(0);
  const [selected,setSelected]=useState([]),[fill,setFill]=useState([]),[answered,setAnswered]=useState(false);
  const [progress,setProgress]=useState(()=>readProgress(bank.bankId,uid));
  const [learning,setLearning]=useState(false);
  const [favorites,setFavorites]=useState(()=>new Set());
  const [searchFilters,setSearchFilters]=useState(defaultSearchFilters);
  const [searchResults,setSearchResults]=useState([]),[searched,setSearched]=useState(false);
  const scrollToUnlock=useRef(false);
  const currentLearningId=useRef(null);
  const unlockContext=useRef(null);
  const trialUser=useMemo(()=>uid?{id:uid,privacy:{cloudSync:false,shareStats:false}}:null,[uid]);
  const trialSubject='custom_trial_'+bank.bankId;
  const trialBank=useMemo(()=>rows.reduce((result,q)=>{(result[q.lectureId]??=[]).push(q);return result;},{}),[rows]);
  const chapterOptions=useMemo(()=>[...new Map(rows.map(q=>[q.lectureId,{id:q.lectureId,name:q.category}])).values()],[rows]);
  const brushedIds=useMemo(()=>new Set(rows.filter(q=>progress[q.id]).map(q=>q.id)),[rows,progress]);
  const wrongIds=useMemo(()=>new Set(rows.filter(q=>progress[q.id]==='wrong').map(q=>q.id)),[rows,progress]);
  const emptyIds=useMemo(()=>new Set(),[]);
  useEffect(()=>{
    if(learning)return;
    const d=dialog.current;if(!d)return;
    if(!d.open)d.showModal();
    if(scrollToUnlock.current){scrollToUnlock.current=false;unlockRef.current?.scrollIntoView({block:'nearest'});}
    return()=>{if(d.open)d.close();};
  },[learning]);
  const recordId=(id,correct)=>{
    if(!rows.some(q=>q.id===id))return;
    setProgress(prev=>{const next={...prev,[id]:correct?'right':'wrong'};writeProgress(bank.bankId,uid,next);return next;});
  };
  const startLearning=()=>{unlockContext.current=null;dialog.current?.close();setLearning(true);};
  const leaveLearning=()=>{currentLearningId.current=null;unlockContext.current=null;setLearning(false);};
  const unlockFromLearning=context=>{unlockContext.current=context&&typeof context.mode==='string'?context:{mode:'smart-learning',questionId:currentLearningId.current};scrollToUnlock.current=true;setLearning(false);};
  const load=async()=>{
    if(loading||rows.length)return;
    setLoading(true);setError('');
    try{
      const r=await api.getPrivateBankTrial(bank.bankId);
      if(!r?.payload?.questions?.length||r.payload.questions.length>30||r.payload.questions.length!==bank.trialCount)throw Error('试用内容校验失败');
      const normalized=parsePrivateBank(r.payload,{...bank,questionCount:r.payload.questions.length});
      const byId=new Map(Object.values(normalized).flat().map(q=>[q.id,q]));
      const next=r.payload.questions.map(q=>byId.get(q.id));
      if(next.some(q=>!q))throw Error('试用题目格式错误');
      setRows(next);
    }catch(err){setError(err.message||'试用题目读取失败');}
    finally{setLoading(false);}
  };
  const unlock=context=>{if(context&&typeof context.mode==='string')unlockContext.current=context;unlockRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'});};
  const redeem=async e=>{
    e.preventDefault();
    if(!uid){dialog.current?.close();onClose();onRequireLogin?.();return;}
    if(redeeming||!code.trim())return;
    setRedeeming(true);setError('');
    try{
      const result=await api.redeemPrivateBank(code.trim().replace(/\s+/g,'').toUpperCase(),bank.bankId);
      if(result?.bank?.bankId!==bank.bankId)throw Error('邀请码不属于当前题库');
      // Only transfer anonymous IDs; never transfer trial plaintext.
      const prefix='PRV-'+bank.bankId+'-Q';
      const entries=Object.entries({...readProgress(bank.bankId,null),...progress}).filter(([id,v])=>id.startsWith(prefix)&&/^[1-9][0-9]*$/.test(id.slice(prefix.length))&&(v==='right'||v==='wrong'));
      let sampled=rows;
      // If the user redeems without reopening the trial, recover the same
      // immutable snapshot for safe migration; redemption itself must succeed.
      if(!sampled.length&&bank.trialEnabled){
        try{
          const r=await api.getPrivateBankTrial(bank.bankId);
          if(r?.payload?.questions?.length>0&&r.payload.questions.length<=30)sampled=Object.values(parsePrivateBank(r.payload,{...bank,questionCount:r.payload.questions.length})).flat();
        }catch{/* leave old trial progress intact if no snapshot is available */}
      }
      let fingerprints={};
      try{fingerprints=await trialFingerprints(sampled);}catch{/* fail closed for progress migration */}
      const context=unlockContext.current||{questionId:currentLearningId.current||rows[index]?.id||null,mode:currentLearningId.current?'smart-learning':mode,keyword:mode==='search'?keyword:'',filters:mode==='search'?searchFilters:null};
      dialog.current?.close();
      onUnlock?.(result.bank,{...context,fingerprints,progress:{brushed:entries.map(([id])=>id),wrong:entries.filter(([,v])=>v==='wrong').map(([id])=>id)}});
    }catch(err){setError(err.message||'解锁失败');}
    finally{setRedeeming(false);}
  };
  const current=rows[index];
  const go=i=>{if(i<0||i>=rows.length)return;currentLearningId.current=null;unlockContext.current=null;setIndex(i);setSelected([]);setFill([]);setAnswered(false);setMode('practice');};
  const record=correct=>{
    if(!current||answered)return;
    recordId(current.id,correct);setAnswered(true);
  };
  const submit=indices=>{
    if(!current||!indices.length)return;
    const correct=Array.isArray(current.rawAnswer)?current.rawAnswer.map(Number):current.options.map((opt,i)=>answerTexts(current).includes(String(opt))?i:-1).filter(i=>i>=0);
    record(indices.length===correct.length&&indices.every(i=>correct.includes(i)));
  };
  const clickOption=i=>{
    if(answered)return;
    if(current.type==='multiple')setSelected(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i]);
    else{setSelected([i]);submit([i]);}
  };
  const performSearch=()=>{setSearchResults(searchQuestionBank(rows,keyword,searchFilters,brushedIds,favorites));setSearched(true);};
  const related=useMemo(()=>current?recommendRelatedQuestions(current,rows.filter(q=>q.id!==current.id),5,{}):[],[current,rows]);
  const wrong=rows.filter(q=>progress[q.id]==='wrong');
  const hasLocked=bank.questionCount>rows.length;
  if(learning)return createPortal(<div className="fixed inset-0 z-[100] flex min-h-0 flex-col overflow-hidden bg-slate-100 dark:bg-slate-900">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50 px-3 py-2 text-xs dark:border-indigo-900 dark:bg-indigo-950"><span className="font-bold text-indigo-700 dark:text-indigo-300">免费试用 · 固定 {rows.length} 题 · 进度仅保存在本机</span>{hasLocked&&<button type="button" className="font-bold text-indigo-700 underline dark:text-indigo-300" onClick={unlockFromLearning}>解锁全部题库</button>}<button type="button" className="text-slate-600 dark:text-slate-300" onClick={leaveLearning}>返回试用</button></div>
    <div className="min-h-0 flex-1 overflow-y-auto"><SmartLearning subject={trialSubject} subjectName={bank.name+' · 免费试用'} bank={trialBank} user={trialUser} wrongIds={wrongIds} masteredIds={emptyIds} brushedIds={brushedIds} favoriteIds={favorites} onToggleFavorite={id=>setFavorites(prev=>{const next=new Set(prev);next.has(id)?next.delete(id):next.add(id);return next;})} chapterOptions={chapterOptions} onBack={leaveLearning} onAttempt={attempt=>{currentLearningId.current=attempt.questionId;recordId(attempt.questionId,attempt.personalCorrect);}} trialMode onTrialUnlock={hasLocked?unlockFromLearning:undefined} onTrialQuestion={id=>{currentLearningId.current=id;}}/></div>
  </div>,document.body);
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();onClose();}} aria-label={'试用 '+bank.name} className="qbank-modal-panel qbank-native-dialog m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-black/60 dark:bg-slate-900 dark:text-slate-100">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><div className="min-w-0"><h2 className="break-words text-lg font-bold">{bank.name}</h2><p className="text-xs text-slate-500">邀请码解锁 · 共 {bank.questionCount} 题{bank.trialEnabled?' · 固定 '+bank.trialCount+' 题免费试用':''}</p></div><button type="button" onClick={onClose} aria-label="关闭" className="p-2"><X size={20}/></button></header>
    <div className="space-y-4 p-4 sm:p-6">
      <p className="whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">{bank.description}</p>
      <div ref={unlockRef} className="space-y-2 rounded-xl border border-indigo-200 p-4 dark:border-indigo-800"><h3 className="flex items-center gap-2 font-bold"><LockKeyhole size={17}/>解锁完整题库</h3><p className="whitespace-pre-wrap break-words text-sm">{bank.contact||('请联系 '+(bank.creatorLabel||'题库创建者')+' 获取邀请码')}</p>
        <form onSubmit={redeem} className="flex flex-col gap-2 sm:flex-row"><input aria-label="当前题库邀请码" placeholder="输入 QB- 开头的邀请码" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent p-2 dark:border-slate-700"/><button type="submit" className={primary} disabled={redeeming||!!uid&&!code.trim()}>{uid?(redeeming?'正在解锁…':'解锁全部题库'):'登录后解锁'}</button></form>
        <p className="text-xs text-slate-500">解锁时继承本设备的试用答题记录。</p>
      </div>
      {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
      {bank.trialEnabled&&!rows.length&&<button type="button" onClick={load} disabled={loading} className={primary}>{loading?'正在读取固定试用题…':'免费试用 '+bank.trialCount+' 题（无需登录）'}</button>}
      {!!rows.length&&<>
        <div className="flex flex-wrap items-center gap-2">{[['practice','顺序练习'],['learning','智能学习 / 突击'],['search','搜索'],['wrong','易错题'],['related','易混题'],['browse','速览']].map(([id,label])=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>{if(id==='learning'){startLearning();return;}currentLearningId.current=null;unlockContext.current=null;setMode(id);}} className={button+(mode===id?' !border-indigo-400 text-indigo-600 dark:text-indigo-300':'')}>{label}</button>)}<span className="ml-auto text-xs text-slate-500">已练习 {rows.filter(q=>progress[q.id]).length}/{rows.length}</span></div>
        {mode==='practice'&&current&&<>
          <QuizQuestionPanel key={current.id} currentQ={current} isQuiz isAnswered={answered} selectedIndices={selected} fillInputs={fill} onOptionClick={clickOption} onSubmit={()=>submit(selected)} onFillInputChange={(i,v)=>setFill(prev=>{const next=[...prev];next[i]=v;return next;})} onFillSubmit={()=>record(gradeFill(parseFillAnswer(current.options?.[0],current.question).map((_,i)=>fill[i]||''),parseFillAnswer(current.options?.[0],current.question)).isCorrect)} headerAction={<QuestionCompare disabled={!answered} current={current} bank={trialBank} chapterOptions={chapterOptions} brushedIds={brushedIds} favoriteIds={favorites} onTrialUnlock={hasLocked?unlock:undefined}/>} motionIndex={index} onSwipeQuestion={d=>go(index+d)}/>
          {current.type==='big'&&!answered&&<div className="flex gap-2"><button type="button" className={button} onClick={()=>record(true)}>自评记得</button><button type="button" className={button} onClick={()=>record(false)}>自评未记住</button></div>}
          {answered&&<div className="rounded-xl border border-indigo-100 p-4 text-sm dark:border-indigo-900"><h3 className="mb-2 font-bold">答案解析</h3><Markdown content={current.explanation||'暂无解析'}/></div>}
          <div className="flex items-center justify-between gap-2"><button type="button" className={button} disabled={index===0} onClick={()=>go(index-1)}><ChevronLeft size={16}/>上一题</button><span className="text-sm tabular-nums">{index+1}/{rows.length}</span><button type="button" className={button} onClick={()=>index+1<rows.length?go(index+1):unlock()}>{index+1<rows.length?'下一题':'解锁更多'}<ChevronRight size={16}/></button></div>
        </>}
        {mode==='search'&&<DashboardSearchPanel embedded open searchKeyword={keyword} setSearchKeyword={setKeyword} searchFilters={searchFilters} setSearchFilters={setSearchFilters} chapterOptions={chapterOptions} performSearch={performSearch} searchResults={searchResults} showSearchResults={searched} setSearchResults={setSearchResults} setShowSearchResults={setSearched} openSearchQuestion={i=>{const q=searchResults[i];if(q)go(rows.findIndex(item=>item.id===q.id));}} favoriteIds={favorites}/>}
        {mode!=='practice'&&mode!=='search'&&<div className="space-y-2">{(mode==='wrong'?wrong:mode==='related'?related.map(x=>x.question):rows).map(q=><button key={q.id} type="button" className="block w-full rounded-xl border border-slate-200 p-3 text-left text-sm dark:border-slate-700" onClick={()=>go(rows.findIndex(item=>item.id===q.id))}>{q.question}<span className="mt-1 block text-xs text-slate-500">{q.category}</span></button>)}</div>}
        {hasLocked&&<PrivateBankUnlockGate onUnlock={unlock} label={mode==='search'?'解锁全部题库，获取更多搜索结果':mode==='wrong'?'解锁全部题库，获得更全面的易错分析':mode==='related'?'解锁全部题库，发现更多相似题目':mode==='browse'?'解锁后继续浏览剩余题目':'解锁全部题库，继续学习'}/>}
      </>}
    </div>
  </dialog>;
}
