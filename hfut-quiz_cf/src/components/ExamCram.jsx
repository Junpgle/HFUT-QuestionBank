import {useEffect,useMemo,useRef,useState} from 'react';
import {parseFillAnswer} from '../utils/fillAnswer';
import {learningAttempt} from '../learning/attempt';
import {useStudyTimeTracker} from '../utils/studyTime';
import {examAttempts,nextCramQuestion,summarizeCram} from '../learning/examCram';
import {REQUIRED_STRENGTHENING} from '../learning/scheduler';

const answerIndices=q=>Array.isArray(q.rawAnswer)?q.rawAnswer.map(Number):typeof q.rawAnswer==='number'?[q.rawAnswer]:String(q.rawAnswer??'').match(/[A-H]/gi)?.map(x=>x.toUpperCase().charCodeAt(0)-65)||[];
const validQuestion=q=>q?.id&&(q.type==='big'?q.options?.some(Boolean)||q.rawAnswer:q.type==='fill'?parseFillAnswer(q.options?.[0],q.question).length>0:['single','multiple','judgment'].includes(q.type)&&Array.isArray(q.options)&&answerIndices(q).length>0&&answerIndices(q).every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length));

// Only the scheduling/commit controller differs from regular smart learning.
// The shared Session renders every question, sidebar, shortcut and action.
export function ExamCram({Session,subject,subjectName,subjectShortName,onHome,navActions,modeSwitcher=null,exam,questionsInScope,bank,privateBankProvider,chapterOptions,shuffleOptions,user,wrongIds,masteredIds,brushedIds,favoriteIds,attemptHistory,onToggleFavorite,onAttempt,onSkip,onBack,trialMode=false,onTrialUnlock,onTrialQuestion}){
  const questions=useMemo(()=>new Map((questionsInScope||[]).filter(q=>privateBankProvider?q.validForCram:validQuestion(q)).map(q=>[q.id,q])),[questionsInScope,privateBankProvider]);
  const ids=useMemo(()=>[...questions.keys()],[questions]);
  const idSet=useMemo(()=>new Set(ids),[ids]);
  // Keep completed attempts for this session even if shared history is refreshed.
  // examAttempts deduplicates the two sources by attempt ID.
  const [sessionAttempts,setSessionAttempts]=useState([]);
  const attempts=useMemo(()=>examAttempts([...sessionAttempts,...attemptHistory],exam,idSet),[attemptHistory,sessionAttempts,exam,idSet]);
  const priority={wrongIds,masteredIds,brushedIds};
  const [qid,setQid]=useState(()=>nextCramQuestion(ids,attempts,priority));
  const [answer,setAnswer]=useState({});
  const [sequence,setSequence]=useState(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [elapsed,setElapsed]=useState(0);
  const [snapshots,setSnapshots]=useState([]),[viewId,setViewId]=useState(null);
  const [nowTick,setNowTick]=useState(()=>Date.now());
  const [privateQState,setPrivateQState]=useState({id:null,question:null,error:'',attempt:0});
  const [privateRetryCount,setPrivateRetryCount]=useState(0);
  const displayId=viewId||qid;
  useEffect(()=>{
    if(!privateBankProvider||!displayId)return undefined;
    let active=true;
    privateBankProvider.getQuestion(displayId).then(question=>{
      if(active)setPrivateQState({id:displayId,question:question||null,error:question?'':'未能从私密题库读取该题',attempt:privateRetryCount});
    }).catch(err=>{
      if(active)setPrivateQState({id:displayId,question:null,error:err?.message||'从私密题库读取题目失败',attempt:privateRetryCount});
    });
    return ()=>{active=false;};
  },[privateBankProvider,displayId,privateRetryCount]);
  const privateQuestion=privateQState.id===displayId&&privateQState.attempt===privateRetryCount?privateQState.question:null;
  const privateLoading=Boolean(privateBankProvider&&displayId&&(privateQState.id!==displayId||privateQState.attempt!==privateRetryCount));
  const privateError=privateBankProvider&&displayId&&privateQState.id===displayId&&privateQState.attempt===privateRetryCount?privateQState.error:'';
  const guard=useRef(false);
  const q=privateBankProvider?privateQuestion:questions.get(qid);
  const metrics=useMemo(()=>summarizeCram(ids,attempts),[ids,attempts]);
  useStudyTimeTracker({user,subject,mode:'smart-learning',enabled:!trialMode&&!!q});
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden&&document.hasFocus()){setElapsed(n=>n+1);setNowTick(Date.now());}},1000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{
    if(qid&&!questions.has(qid)){setQid(nextCramQuestion(ids,attempts,{wrongIds,masteredIds,brushedIds}));setAnswer({});setSequence(n=>n+1);}
    else if(!qid&&ids.length){setQid(nextCramQuestion(ids,attempts,{wrongIds,masteredIds,brushedIds}));}
    if(viewId&&!questions.has(viewId))setViewId(null);
  },[questions,qid,ids,attempts,wrongIds,masteredIds,brushedIds,viewId]);
  function advance(nextIds,nextAttempts){
    setQid(nextCramQuestion(nextIds,nextAttempts,priority));setAnswer({});setSequence(n=>n+1);setViewId(null);
  }
  async function finish(rating){
    if(!q||guard.current||viewId||!answer.result)return false;
    guard.current=true;setBusy(true);setError('');
    const at=Date.now(),id=globalThis.crypto?.randomUUID?.()||at.toString(36)+'-'+Math.random().toString(36).slice(2);
    const stats=learningAttempt(q,{kind:'recall'},answer,rating,{id,at});
    if(!stats){guard.current=false;setBusy(false);return false;}
    const entry={id,questionId:q.id,action:'answer',source:'exam-cram',exam,isCorrect:stats.personalCorrect,timestamp:stats.timestamp};
    setSessionAttempts(prev=>[...prev,entry]);
    setSnapshots(prev=>[...prev.filter(x=>x.id!==q.id),{id:q.id,answer:{...answer},rating}]);
    try{await onAttempt({...stats,source:'exam-cram',exam});}
    catch{setError('本次作答已保留在当前会话，但共享记录保存失败。');}
    finally{advance(ids,[...attempts,entry]);guard.current=false;setBusy(false);}
    return true;
  }
  function skip(){
    if(!q||busy||guard.current||viewId)return;
    const remaining=ids.filter(id=>id!==q.id);
    onSkip(q.id);advance(remaining,attempts.filter(a=>a.questionId!==q.id));setError('');
  }
  // Inspect completed questions without changing the pending answer or scheduling.
  const browsable=ids.filter(id=>metrics.stats.has(id)&&id!==qid);
  const viewIndex=viewId?browsable.indexOf(viewId):-1;
  const displayQ=privateBankProvider?privateQuestion:(questions.get(viewId)||q);
  const lastSnapshot=viewId?snapshots.find(x=>x.id===viewId):null;
  const currentStats=metrics.stats.get(displayQ?.id);
  const grid=ids.map(id=>{
    const s=metrics.stats.get(id);
    return {id,status:!s?'new':!s.correct?'relearn':s.streak>=REQUIRED_STRENGTHENING?'complete':'pending',
      strength:Math.min(REQUIRED_STRENGTHENING,s?.streak||0),available:id===qid||Boolean(s)};
  });
  const inspect=id=>{if(!busy)setViewId(id===qid?null:id);};
  return <Session
    subjectName={subjectName} subjectShortName={subjectShortName} onHome={onHome} navActions={navActions} modeSwitcher={modeSwitcher}
    trialMode={trialMode} onTrialUnlock={onTrialUnlock} onTrialQuestion={onTrialQuestion}
    compareBank={bank} privateBankProvider={privateBankProvider} brushedIds={brushedIds} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite}
    chapterOptions={chapterOptions} attemptHistory={attemptHistory}
    q={displayQ} task={displayQ?{id:displayQ.id,kind:'recall'}:null}
    card={displayQ?{reps:metrics.stats.get(displayQ.id)?.count||0}:null} shuffleOptions={shuffleOptions}
    questionGrid={grid} onSelectGrid={inspect} showLearnedGrid={false} olderLearnedCount={0}
    cram={{...metrics,scopeTotal:ids.length,elapsed,question:currentStats}}
    sessionKey={sequence} now={nowTick} busy={busy} error={error}
    privateLoading={privateLoading} privateError={privateError}
    onRetryPrivate={()=>setPrivateRetryCount(n=>n+1)}
    answer={viewId?(lastSnapshot?.answer||{}):answer} isHistory={Boolean(viewId)} isInspection={Boolean(viewId&&!lastSnapshot)}
    historyRating={lastSnapshot?.rating??null}
    canPrev={viewId?viewIndex>0:browsable.length>0} canNext={Boolean(viewId)}
    onPrev={()=>inspect(browsable[viewId?viewIndex-1:browsable.length-1]||qid)}
    onNext={()=>inspect(browsable[viewIndex+1]||qid)} onCurrent={()=>setViewId(null)}
    onAnswer={setAnswer} onDone={finish} onSkip={viewId?undefined:skip} onExit={onBack}
  />;
}
