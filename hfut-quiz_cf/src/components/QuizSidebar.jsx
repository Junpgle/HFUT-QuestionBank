import {memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useMovingQuestionIndicator} from '../utils/studyMotion';
import {SPRING_POP,triggerMicroPop} from '../utils/animeMotion';
import {computeQuizSessionStats,createQuizSessionClock,formatAvgPace,formatQuizDuration} from '../utils/quizSessionStats';
import {getQuestionStateKey} from '../utils/questionStateKey.js';
import {FullscreenButton} from './FullscreenButton';
import {Button} from './ui/Button.jsx';
import {ICON_BUTTON} from './ui/styles.js';
import {Clock,Pause,Play,RotateCcw} from 'lucide-react';

function QuizSessionStats({sessionKey,sessionClock=null,questions,answerResults,isQuiz}){
  const [fallbackClock]=useState(()=>createQuizSessionClock(0));
  const clock=sessionClock||fallbackClock;
  const [elapsedSeconds,setElapsedSeconds]=useState(()=>Math.floor(clock.getElapsedMs()/1000));
  const [clockState,setClockState]=useState(()=>clock.getState());

  useEffect(()=>{
    if(!sessionClock){
      fallbackClock.reset(0);
      fallbackClock.setVisible(!document.hidden);
      fallbackClock.setActive(true);
    }

    const syncDisplay=()=>{
      clock.checkIdle();
      setElapsedSeconds(Math.floor(clock.getElapsedMs()/1000));
      const nextState=clock.getState();
      setClockState(prev=>(
        prev.active===nextState.active&&
        prev.visible===nextState.visible&&
        prev.paused===nextState.paused&&
        prev.reviewing===nextState.reviewing&&
        prev.idle===nextState.idle&&
        prev.running===nextState.running
          ?prev
          :nextState
      ));
    };

    const frame=requestAnimationFrame(syncDisplay);
    const unsubscribe=clock.subscribe(syncDisplay);

    const handleVisibility=()=>{
      if(!sessionClock){
        fallbackClock.setVisible(!document.hidden);
      }
      syncDisplay();
    };

    document.addEventListener('visibilitychange',handleVisibility);
    const interval=clockState.running?setInterval(syncDisplay,1000):null;

    return ()=>{
      cancelAnimationFrame(frame);
      unsubscribe();
      if(interval!=null)clearInterval(interval);
      document.removeEventListener('visibilitychange',handleVisibility);
      if(!sessionClock){
        fallbackClock.setActive(false);
      }
    };
  },[sessionKey,sessionClock,fallbackClock,clock,clockState.running]);

  const stats=useMemo(()=>computeQuizSessionStats(questions,answerResults),[questions,answerResults]);
  const correctNumRef=useRef(null);
  const prevCorrectRef=useRef(stats.correct);
  useEffect(()=>{
    const prev=prevCorrectRef.current;
    prevCorrectRef.current=stats.correct;
    if(stats.correct>prev&&correctNumRef.current){
      return triggerMicroPop(correctNumRef.current,{scale:[0.8,1],ease:SPRING_POP()});
    }
    return undefined;
  },[stats.correct]);
  const accuracyColor=stats.accuracy==null
    ?'text-slate-400 dark:text-slate-500'
    :stats.accuracy>=80
      ?'text-emerald-600 dark:text-emerald-400'
      :stats.accuracy>=60
        ?'text-amber-600 dark:text-amber-400'
        :'text-red-600 dark:text-red-400';
  const progressPercent=stats.total>0?Math.min(100,Math.round((stats.answered/stats.total)*100)):0;

  return (
    <div data-testid="quiz-session-stats" className="border-b border-slate-100 px-4 py-3 space-y-2.5 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Clock size={14} className="shrink-0 text-slate-400" aria-hidden="true"/>
          <span>本次用时</span>
          {clockState.paused?(
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">已暂停</span>
          ):clockState.reviewing?(
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">看答案</span>
          ):clockState.idle?(
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">静置暂停</span>
          ):null}
        </div>
        <div className="flex items-center gap-1.5">
          <time translate="no" className="notranslate font-mono text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">
            {formatQuizDuration(elapsedSeconds)}
          </time>
          <button
            type="button"
            onClick={()=>{
              clock.togglePause();
              setClockState(clock.getState());
              setElapsedSeconds(Math.floor(clock.getElapsedMs()/1000));
            }}
            aria-label={clockState.paused?'继续计时':'暂停计时'}
            title={clockState.paused?'继续计时':'暂停计时'}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            {clockState.paused?<Play size={12} aria-hidden="true"/>:<Pause size={12} aria-hidden="true"/>}
          </button>
        </div>
      </div>

      {isQuiz&&(
        <>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 px-2 py-2 text-center dark:bg-slate-950/70">
            <div className="min-w-0">
              <p className="text-[0.625rem] text-slate-400 dark:text-slate-500">准确率</p>
              <p translate="no" className={`notranslate mt-0.5 text-xs font-bold tabular-nums ${accuracyColor}`}>
                {stats.accuracy==null?'—':`${stats.accuracy}%`}
              </p>
            </div>
            <div className="min-w-0 border-x border-slate-200/80 px-1 dark:border-slate-800">
              <p className="text-[0.625rem] text-slate-400 dark:text-slate-500">对 / 错</p>
              <p translate="no" className="notranslate mt-0.5 text-xs font-bold tabular-nums">
                <span ref={correctNumRef} className="inline-block text-emerald-600 dark:text-emerald-400">{stats.correct}</span>
                <span className="mx-0.5 text-slate-300 dark:text-slate-600">/</span>
                <span className="text-red-600 dark:text-red-400">{stats.wrong}</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[0.625rem] text-slate-400 dark:text-slate-500">均速</p>
              <p translate="no" className="notranslate mt-0.5 truncate text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                {formatAvgPace(elapsedSeconds,stats.answered)}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500 transition-[width] duration-300 dark:bg-blue-400"
                style={{width:`${progressPercent}%`}}
              />
            </div>
            <div className="flex items-center justify-between text-[0.625rem] tabular-nums text-slate-400 dark:text-slate-500">
              <span>已答 {stats.answered} / {stats.total} 题</span>
              <span>剩余 {stats.remaining} 题</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const QuizSidebarButton=memo(function QuizSidebarButton({index,isCurrent,status}){
  let statusColor='bg-slate-50 text-slate-400 hover:bg-slate-100 dark:bg-slate-950 dark:text-slate-500 dark:hover:bg-slate-800';
  if(isCurrent)statusColor='bg-blue-600 text-white shadow-md';
  else if(status==='correct')statusColor='bg-green-50 text-green-700 border border-green-200 dark:bg-green-950/20 dark:text-green-400 dark:border-green-900/40';
  else if(status==='wrong')statusColor='bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/40';
  return (
    <button data-qbank-question-index={index} aria-current={isCurrent?'true':undefined} className={`aspect-square rounded-lg text-sm font-bold flex items-center justify-center ${statusColor}`}>
      {index+1}
    </button>
  );
});

function useIsDesktopSidebar(){
  const [isDesktop,setIsDesktop]=useState(()=>{
    if(typeof window==='undefined'||typeof window.matchMedia!=='function')return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });
  useEffect(()=>{
    if(typeof window==='undefined'||typeof window.matchMedia!=='function')return undefined;
    const media=window.matchMedia('(min-width: 768px)');
    const sync=()=>setIsDesktop(media.matches);
    sync();
    if(media.addEventListener)media.addEventListener('change',sync);
    else media.addListener?.(sync);
    return ()=>{
      if(media.removeEventListener)media.removeEventListener('change',sync);
      else media.removeListener?.(sync);
    };
  },[]);
  return isDesktop;
}

const QuizSidebarContent=memo(function QuizSidebarContent({
  questions,
  currentIndex,
  answerResults,
  currentMode,
  isQuiz,
  onExit,
  onChangeQuestion,
  hideTopControls = false,
  sessionKey,
  sessionClock = null,
}) {
  const gridRef=useMovingQuestionIndicator(currentIndex+':'+questions.length+':'+(questions[currentIndex]?.id??''));
  const scrollRef=useRef(null);
  const activeQuestionId=questions[currentIndex]?.id;
  const resolvedSessionKey=sessionKey||`${currentMode}:${questions.length}:${questions[0]?.id??''}:${questions[questions.length-1]?.id??''}`;
  const handleGridClick=useCallback(e=>{
    const button=e.target.closest?.('[data-qbank-question-index]');
    if(!button)return;
    const idx=Number(button.dataset.qbankQuestionIndex);
    if(Number.isInteger(idx))onChangeQuestion(idx);
  },[onChangeQuestion]);
  useLayoutEffect(()=>{
    const scroller=scrollRef.current;
    if(!scroller||!scroller.clientHeight)return;
    const frame=requestAnimationFrame(()=>{
      const active=scroller.querySelector('[data-qbank-question-index="'+currentIndex+'"]');
      if(!active)return;
      const viewport=scroller.getBoundingClientRect();
      const item=active.getBoundingClientRect();
      const margin=8;
      if(item.top>=viewport.top+margin&&item.bottom<=viewport.bottom-margin)return;
      const centeredTop=scroller.scrollTop+item.top-viewport.top-(scroller.clientHeight-item.height)/2;
      const maxTop=Math.max(0,scroller.scrollHeight-scroller.clientHeight);
      scroller.scrollTo({
        top:Math.max(0,Math.min(maxTop,centeredTop)),
        behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
      });
    });
    return ()=>cancelAnimationFrame(frame);
  },[currentIndex,questions.length,activeQuestionId]);
  return (
    <div data-wide-study-sidebar data-floating-sidebar className={`hidden md:flex md:ml-3 ${hideTopControls ? 'md:mt-[calc(var(--qbank-nav-offset)+0.75rem)] md:mb-3' : 'md:my-3'} w-72 shrink-0 flex-col overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white/95 shadow-card backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95`}>
      {hideTopControls ? (
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">答题卡</span>
          <span translate="no" className="notranslate text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">{currentIndex + 1} / {questions.length}</span>
        </div>
      ) : (
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
          <Button variant="secondary" onClick={onExit} aria-label="退出练习" title="退出练习 (Esc)" className="px-3 [@media(pointer:coarse)]:min-h-11">
            <RotateCcw size={16} aria-hidden="true" />
            <span data-quiz-exit-label>退出练习</span>
          </Button>
          <FullscreenButton className={ICON_BUTTON} size={18} />
        </div>
      )}

      <QuizSessionStats
        key={resolvedSessionKey}
        sessionKey={resolvedSessionKey}
        sessionClock={sessionClock}
        questions={questions}
        answerResults={answerResults}
        isQuiz={isQuiz}
      />

      <div ref={scrollRef} data-testid="quiz-sidebar-scroll" className="flex-1 min-h-0 overflow-y-auto p-4">
        <div ref={gridRef} onClick={handleGridClick} className="relative grid grid-cols-5 gap-2 qbank-question-grid">
          <span hidden aria-hidden="true" data-qbank-question-indicator className="qbank-question-indicator"/>
          {questions.map((q, i) => (
            <QuizSidebarButton
              key={i}
              index={i}
              isCurrent={i === currentIndex}
              status={answerResults[getQuestionStateKey(q.id)]}
            />
          ))}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 text-xs text-center text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {currentMode === 'mistakes' ? '错题复习模式' : currentMode === 'favorites' ? '收藏夹模式' : (isQuiz ? '刷题模式' : '背题模式')}
      </div>
    </div>
  );
});

export const QuizSidebar=memo(function QuizSidebar(props){
  const isDesktop=useIsDesktopSidebar();
  if(!isDesktop)return null;
  return <QuizSidebarContent {...props}/>;
});
