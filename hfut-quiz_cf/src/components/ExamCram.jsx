import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ChevronRight,Repeat,Zap} from 'lucide-react';
import {QuizQuestionPanel} from './QuizQuestionPanel';
import {FullscreenButton} from './FullscreenButton';
import {Markdown} from './Markdown';
import {gradeFill,parseFillAnswer} from '../utils/fillAnswer';
import {wrongSelectionTexts} from '../utils/questionSearch';
import {ignoreQuizShortcut,optionShortcutIndex} from '../utils/quizShortcuts';
import {useQuestionScrollReset} from '../utils/studyMotion';
import {useStudyTimeTracker} from '../utils/studyTime';
import {examAttempts,nextCramQuestion,summarizeCram} from '../learning/examCram';

const btn='inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold transition-colors disabled:opacity-50';
const primary=btn+' bg-amber-600 hover:bg-amber-700 text-white';
const secondary=btn+' border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
const card='rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6';
const answerIndices=q=>Array.isArray(q.rawAnswer)?q.rawAnswer.map(Number):typeof q.rawAnswer==='number'?[q.rawAnswer]:String(q.rawAnswer??'').match(/[A-H]/gi)?.map(x=>x.toUpperCase().charCodeAt(0)-65)||[];
const validQuestion=q=>q?.id&&(q.type==='big'?q.options?.some(Boolean)||q.rawAnswer:q.type==='fill'?parseFillAnswer(q.options?.[0],q.question).length>0:['single','multiple','judgment'].includes(q.type)&&Array.isArray(q.options)&&answerIndices(q).length>0&&answerIndices(q).every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length));

export function ExamCram({subject,subjectName,exam,questionsInScope,user,wrongIds,masteredIds,brushedIds,favoriteIds,attemptHistory,onToggleFavorite,onAttempt,onSkip,onBack}){
  const questions=useMemo(()=>new Map((questionsInScope||[]).filter(validQuestion).map(q=>[q.id,q])),[questionsInScope]);
  const ids=useMemo(()=>[...questions.keys()],[questions]);
  const idSet=useMemo(()=>new Set(ids),[ids]);
  const [pending,setPending]=useState([]);
  const attempts=useMemo(()=>examAttempts([...attemptHistory,...pending],exam,idSet),[attemptHistory,pending,exam,idSet]);
  const priority={wrongIds,masteredIds,brushedIds};
  const [qid,setQid]=useState(()=>nextCramQuestion(ids,attempts,priority));
  const [selected,setSelected]=useState([]),[fill,setFill]=useState([]),[revealed,setRevealed]=useState(false),[result,setResult]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [elapsed,setElapsed]=useState(0);
  const guard=useRef(false);
  const q=questions.get(qid);
  const metrics=useMemo(()=>summarizeCram(ids,attempts),[ids,attempts]);
  const scrollRef=useQuestionScrollReset(qid+':'+attempts.length);
  // Infinite cram is a mode of smart learning, not a separate practice entry.
  useStudyTimeTracker({user,subject,mode:'smart-learning',enabled:!!q});
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden&&document.hasFocus())setElapsed(n=>n+1);},1000);return()=>clearInterval(timer);},[]);
  useEffect(()=>{if(!questions.has(qid)){setQid(nextCramQuestion(ids,attempts,{wrongIds,masteredIds,brushedIds}));setSelected([]);setFill([]);setRevealed(false);setResult(null);}},[questions,qid,ids,attempts,wrongIds,masteredIds,brushedIds]);
  useEffect(()=>{const saved=new Set(attemptHistory.map(h=>h.id));setPending(prev=>prev.some(h=>saved.has(h.id))?prev.filter(h=>!saved.has(h.id)):prev);},[attemptHistory]);

  async function finish(ok,{indices=selected,inputs=fill,forgot=false,assisted=false,self=false}={}){
    if(!q||guard.current||result)return;
    guard.current=true;setBusy(true);setError('');
    const disputed=q.masteryEligible===false;
    const personalCorrect=Boolean(ok&&!assisted);
    const objective=!self&&!disputed&&!assisted;
    const attemptId=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    const timestamp=new Date().toISOString();
    const userAnswer=forgot?'忘记了':self?(ok?'自评掌握':'自评未掌握'):q.type==='fill'?inputs.join('；'):indices.map(i=>String.fromCharCode(65+i)).join('');
    const entry={id:attemptId,questionId:q.id,action:'answer',source:'exam-cram',exam,isCorrect:personalCorrect,timestamp};
    setPending(prev=>[...prev,entry]);
    setResult({ok:personalCorrect,forgot,assisted});
    setRevealed(true);
    try{await onAttempt({attemptId,questionId:q.id,questionType:q.type,questionTitle:q.question||'',category:q.category||'',isCorrect:!!ok,personalCorrect,objective,countMastered:!disputed&&personalCorrect,userAnswer:userAnswer.slice(0,200),timestamp,source:'exam-cram',exam,...(objective&&!ok&&['single','multiple'].includes(q.type)?{wrongOptionTexts:wrongSelectionTexts(q,indices)}:{})});}
    catch{setError('本次作答已保留在当前会话，但共享记录保存失败。');}
    finally{guard.current=false;setBusy(false);}
  }
  function submit(indices=selected){
    if(!indices.length||result)return;
    const correct=answerIndices(q);
    finish(indices.length===correct.length&&indices.every(i=>correct.includes(i)),{indices});
  }
  function option(i){
    if(result||busy)return;
    if(q.type==='multiple')setSelected(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i]);
    else{setSelected([i]);submit([i]);}
  }
  function fillSubmit({usedHint=false}={}){
    if(!fill.some(x=>String(x??'').trim()))return;
    const blanks=parseFillAnswer(q.options?.[0],q.question);
    const inputs=blanks.map((_,i)=>fill[i]||'');
    finish(gradeFill(inputs,blanks).isCorrect,{inputs,assisted:usedHint});
  }
  function skip(){
    if(!q||busy||guard.current||result)return;
    const remaining=ids.filter(id=>id!==q.id);
    onSkip(q.id);
    setQid(nextCramQuestion(remaining,attempts.filter(a=>a.questionId!==q.id),priority));setSelected([]);setFill([]);setRevealed(false);setResult(null);setError('');
  }
  function next(){
    if(!result||busy||guard.current)return;
    setQid(nextCramQuestion(ids,attempts,priority));setSelected([]);setFill([]);setRevealed(false);setResult(null);setError('');
  }
  useEffect(()=>{
    function key(e){
      if(ignoreQuizShortcut(e)||!q||busy||e.target?.closest?.('button'))return;
      if(e.key==='Escape'){e.preventDefault();onBack();return;}
      if(result&&['Enter',' ','ArrowRight'].includes(e.key)){e.preventDefault();next();return;}
      if(result)return;
      if(['single','multiple','judgment'].includes(q.type)){
        const i=optionShortcutIndex(e.key,q.options.length);
        if(i>=0){e.preventDefault();option(i);return;}
        if(e.key==='Enter'&&q.type==='multiple'&&selected.length){e.preventDefault();submit();return;}
      }
      if(e.key.toLowerCase()==='f'&&q.type!=='big'){e.preventDefault();finish(false,{forgot:true});}
      else if(q.type==='big'&&e.key===' '){e.preventDefault();setRevealed(true);}
    }
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  });
  const coverage=ids.length?Math.round(metrics.covered/ids.length*100):0;
  return <div className="h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950">
    <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="max-w-5xl mx-auto flex items-center gap-3 p-3 sm:px-6">
        <button type="button" onClick={onBack} className={secondary} aria-label="退出突击"><ArrowLeft size={19}/><span className="hidden sm:inline">返回智能学习</span></button>
        <div className="min-w-0 flex-1"><h1 className="flex items-center gap-2 text-lg font-bold text-amber-600 dark:text-amber-400"><Zap size={19}/>考前无限突击</h1><p className="truncate text-xs text-slate-500">{subjectName} · 考试 {exam}</p></div>
        <FullscreenButton/>
      </div>
    </header>
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
      <div className="max-w-5xl mx-auto p-3 sm:p-6 grid lg:grid-cols-[minmax(0,1fr)_260px] gap-4 items-start">
        <aside className={card+' lg:order-2 lg:sticky lg:top-4 space-y-3'}>
          <div className="flex items-center justify-between text-sm font-bold"><span className="flex items-center gap-2"><Repeat size={16}/>无限循环</span><span className="text-amber-600 dark:text-amber-400">第 {metrics.round} 轮</span></div>
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-2 text-center">
            {[['累计作答',metrics.total],['正确率',metrics.total?Math.round(metrics.correct/metrics.total*100)+'%':'—'],['本次时长',Math.floor(elapsed/60)+'分'],['待强化',metrics.weak]].map(([label,value])=><div key={label} className="rounded-xl bg-slate-50 dark:bg-slate-800 p-2"><div className="text-xs text-slate-500">{label}</div><div className="text-lg font-bold tabular-nums">{value}</div></div>)}
          </div>
          <div className="flex justify-between text-sm"><span>题库覆盖率</span><strong>{metrics.covered}/{ids.length}</strong></div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-amber-500 transition-all" style={{width:coverage+'%'}}/></div>
          <p className="text-xs text-slate-500">按智能学习的范围和跳过设置循环，答错优先强化。退出不影响个人考试计划。</p>
        </aside>
        <main className="min-w-0 space-y-3 lg:order-1">
          {!q?<div className={card}>当前范围没有可突击的有效题目，请返回智能学习调整跳过设置。</div>:<>
            <div className={card}>
              {q.type==='big'?<div className="space-y-4">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-500">简答题 · 自评</span><button type="button" className={secondary} onClick={()=>onToggleFavorite(q.id)}>{favoriteIds.has(q.id)?'取消收藏':'收藏'}</button></div>
                <Markdown content={q.question||''}/>
                {revealed?<><div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-4"><Markdown content={q.options?.filter(Boolean).join('\n\n')||String(q.rawAnswer||'')}/></div>{!result&&<div className="flex gap-2"><button type="button" className={secondary+' flex-1'} onClick={()=>finish(false,{self:true})}>没记住</button><button type="button" className={primary+' flex-1'} onClick={()=>finish(true,{self:true})}>记住了</button></div>}</>:<button type="button" className={primary+' w-full'} onClick={()=>setRevealed(true)}>查看参考答案</button>}
              </div>:<QuizQuestionPanel key={q.id+':'+(metrics.total-(result?1:0))} currentQ={q.type==='fill'?q:{...q,rawAnswer:answerIndices(q)}} isQuiz isAnswered={!!result} selectedIndices={selected} fillInputs={fill} isFavorited={favoriteIds.has(q.id)} onToggleFavorite={()=>onToggleFavorite(q.id)} isMastered={masteredIds.has(q.id)} onOptionClick={option} onSubmit={()=>submit()} onFillInputChange={(i,value)=>setFill(prev=>{const next=[...prev];next[i]=value;return next;})} onFillSubmit={fillSubmit}/>}
              {!result&&<div className="mt-4 flex justify-end"><button type="button" disabled={busy} onClick={skip} className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400">跳过此题（同步到智能学习设置）</button></div>}
              {q.masteryEligible===false&&<p className="mt-3 text-xs text-amber-600">原题答案有争议，不计掌握度及客观正确率统计。</p>}
            </div>
            {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
            {result?<><div className={card+' space-y-3'}><p className={'font-bold '+(result.ok?'text-emerald-600':'text-amber-600')}>{result.ok?'回答正确':result.assisted?'使用提示，稍后再强化':result.forgot?'未记住，稍后再强化':'需要再强化'}</p><Markdown content={q.explanation||'暂无解析'}/></div><button type="button" className={primary+' w-full'} disabled={busy} onClick={next}>下一题 <ChevronRight size={19}/></button></>:q.type!=='big'&&<button type="button" className={secondary+' w-full'} disabled={busy} onClick={()=>finish(false,{forgot:true})}>忘记了 · 查看答案</button>}
          </>}
        </main>
      </div>
    </div>
  </div>;
}
