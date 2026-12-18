import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {useLazyPrivateQuestion} from '../utils/useLazyPrivateQuestion.js';
import {blockPrivateQuestionCopy} from '../utils/privateQuestionCopy.js';
import {motionAllowed,useModalExit} from '../utils/studyMotion';
import { ICON_BUTTON } from './ui/styles.js';
import {PrivateBankUnlockGate} from './PrivateBankUnlockGate.jsx';
import {ArrowLeft,CheckCircle2,GitCompareArrows,Layers,Loader2,Search,Sparkles,X,Zap} from 'lucide-react';
import {DashboardSearchPanel} from './DashboardSearchPanel';
import {MemoryKeywordText} from './MemoryKeywordText';
import {Markdown} from './Markdown';
import {getQuestionTypeLabel} from '../utils/questionType';
import {parseFillAnswer} from '../utils/fillAnswer';
import {answerTexts,defaultSearchFilters,recommendRelatedQuestions,searchQuestionBank,orderedSimilarQuestionGroups} from '../utils/questionSearch.js';
import {diffQuestionPair} from '../utils/questionDiff.js';

function RelatedSuggestion({suggestion,provider,scrollRef,onOpen,variant='suggestion'}){
  const {hostRef,question,error,retry}=useLazyPrivateQuestion(provider,provider?suggestion.question.id:null,scrollRef,'240px 0px');
  const item=provider?question:suggestion.question;
  const cardKey=`${variant}:${suggestion.question?.id??item?.id??''}`;
  const isConfusing=Boolean(suggestion.matched||suggestion.historicalCount);
  const badgeClass=isConfusing
    ? 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
    : variant==='group'
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60'
      : 'bg-slate-100 text-slate-600 border-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

  return <div ref={provider?hostRef:undefined} onCopy={provider?blockPrivateQuestionCopy:undefined} className={provider?'select-none':''}>
    {item?(
      <button
        type="button"
        data-qbank-compare-card={`${variant}:${item.id}`}
        onClick={e=>onOpen(item,e.currentTarget)}
        className="group flex w-full flex-col gap-2 rounded-2xl border border-slate-200/85 bg-white p-3.5 text-left transition-all hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-blue-700/70 dark:hover:bg-blue-950/20"
      >
        <div className="line-clamp-2 text-sm font-semibold leading-relaxed text-slate-800 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300">
          {item.question}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className={`inline-flex max-w-full items-center rounded-lg border px-2 py-0.5 font-medium ${badgeClass}`}>
              {suggestion.reason}
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {getQuestionTypeLabel(item.type)}
            </span>
            {item.category&&<span className="max-w-[12rem] truncate text-slate-500 dark:text-slate-400">{item.category}</span>}
          </div>
          <span className="shrink-0 font-semibold text-blue-600 transition-transform group-hover:translate-x-0.5 dark:text-blue-400">
            对比 →
          </span>
        </div>
      </button>
    ):(
      <div data-qbank-compare-host={cardKey} aria-busy={!error} className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
        <span className="min-w-0">{error?'题目读取失败：'+error:'滚动到附近时读取题目'} · {suggestion.reason}</span>
        {error&&<button type="button" onClick={retry} className="shrink-0 font-semibold text-blue-600 dark:text-blue-400">重试</button>}
      </div>
    )}
  </div>;
}

const buttonClass='shrink-0 min-h-10 [@media(pointer:coarse)]:min-h-11 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold border transition-all bg-slate-50 border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/60 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-300 dark:hover:border-blue-800/60';
const empty=new Set();
const diffUnderlineClass='underline decoration-rose-500/90 decoration-2 underline-offset-[3px] dark:decoration-rose-400';

function setCompareTransitionClasses(active){
  document.documentElement.classList.toggle('local-transition',active);
  document.documentElement.classList.toggle('qbank-compare-transition',active);
}

function formatNonChoiceAnswer(question){
  const answers=answerTexts(question);
  return question.type==='fill'
    ? parseFillAnswer(question.options?.[0],question.question).map(a=>a.join(' / ')).join('；')
    : answers.join('\n');
}

function DiffText({text,segments,keywords}){
  if(!segments?.length){
    return <MemoryKeywordText text={text} keywords={keywords}/>;
  }
  return segments.map((part,i)=>(
    part.diff?(
      <span key={i} data-compare-diff className={diffUnderlineClass}>
        <MemoryKeywordText text={part.text} keywords={keywords}/>
      </span>
    ):(
      <MemoryKeywordText key={i} text={part.text} keywords={keywords}/>
    )
  ));
}

function Preview({question,label,tone='current',privateMode=false,diff=null,cardRef=null}){
  const answers=answerTexts(question);
  const fill=question.type==='fill';
  const big=question.type==='big';
  const isCurrent=tone==='current';
  const shellClass=isCurrent
    ? 'border-blue-200/80 bg-white dark:border-blue-900/50 dark:bg-slate-900/90'
    : 'border-indigo-200/80 bg-white dark:border-indigo-900/50 dark:bg-slate-900/90';
  const headerBadgeClass=isCurrent
    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
    : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300';
  const nonChoiceText=(fill||big)?formatNonChoiceAnswer(question):'';

  return <article ref={cardRef} onCopy={privateMode?blockPrivateQuestionCopy:undefined} className={`min-w-0 space-y-3.5 rounded-2xl border p-4 shadow-sm sm:p-5 ${shellClass} ${privateMode?'select-none':''}`}>
    <div className="flex flex-wrap items-center gap-2">
      <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${headerBadgeClass}`}>
        {label} · {getQuestionTypeLabel(question.type)} · {question.category}
      </span>
    </div>
    <h3 className="text-base font-bold leading-relaxed text-slate-900 break-words dark:text-slate-100">
      <DiffText text={question.question} segments={diff?.stem?.segments} keywords={question.memoryKeywords}/>
    </h3>
    {!fill&&!big&&<div className="space-y-2">{(question.options||[]).map((option,i)=>{
      const correct=Array.isArray(question.rawAnswer)?question.rawAnswer.map(Number).includes(i):answers.includes(String(option));
      const optionSegments=diff?.options?.[i]?.segments;
      return <div key={i} className={`flex items-start gap-2.5 rounded-xl border p-3 text-sm transition-colors ${correct?'border-green-300 bg-green-50/90 text-green-900 dark:border-green-800/70 dark:bg-green-950/30 dark:text-green-200':'border-slate-100 bg-slate-50/60 text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'}`}>
        <span className={`shrink-0 font-bold ${correct?'text-green-700 dark:text-green-400':'text-slate-400 dark:text-slate-500'}`}>{String.fromCharCode(65+i)}.</span>
        <span className="min-w-0 flex-1 leading-relaxed break-words"><DiffText text={option} segments={optionSegments} keywords={correct?question.memoryKeywords:undefined}/></span>
        {correct&&<span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-green-100 px-1.5 py-0.5 text-xs font-bold text-green-700 dark:bg-green-900/50 dark:text-green-300"><CheckCircle2 size={13} aria-hidden="true"/>正确</span>}
      </div>;
    })}</div>}
    {(fill||big)&&<div className="rounded-xl border border-green-200/80 bg-green-50/90 p-3.5 text-sm text-green-900 whitespace-pre-wrap break-words dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-200">
      <div className="text-xs font-bold uppercase tracking-wider text-green-700 dark:text-green-400">参考答案</div>
      <div className="mt-1.5 leading-relaxed"><DiffText text={nonChoiceText} segments={diff?.answer?.segments} keywords={question.memoryKeywords}/></div>
    </div>}
    {question.explanation&&<div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-sm leading-relaxed dark:border-blue-900/30 dark:bg-blue-950/20">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-blue-900 dark:text-blue-300">
        <Zap size={14} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
        <span>解析</span>
      </div>
      <Markdown content={question.explanation} memoryKeywords={question.memoryKeywords} size="sm" className="text-slate-700 dark:text-slate-200"/>
    </div>}
  </article>;
}

function ComparisonSummary({current,other,privateMode=false,hasTextDiff=false}){
  const compact=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
  const sameStem=compact(current.question)===compact(other.question);
  const currentAnswers=answerTexts(current).map(compact).filter(Boolean).sort();
  const otherAnswers=answerTexts(other).map(compact).filter(Boolean).sort();
  const answerComparable=currentAnswers.length>0&&otherAnswers.length>0;
  const sameAnswers=answerComparable&&currentAnswers.length===otherAnswers.length&&currentAnswers.every((value,index)=>value===otherAnswers[index]);
  const sameType=current.type===other.type;
  const sameCategory=Boolean(current.category&&other.category&&current.category===other.category);
  const otherKeywords=new Set((other.memoryKeywords||[]).map(compact));
  const sharedKeywords=[...new Set((current.memoryKeywords||[]).filter(value=>otherKeywords.has(compact(value))))].slice(0,4);
  const similarities=[sameType?'题型相同（'+getQuestionTypeLabel(current.type)+'）':null,sameCategory?'所属章节相同（'+current.category+'）':null,sharedKeywords.length?'共同考点：'+sharedKeywords.join('、'):null].filter(Boolean);
  const differences=[sameStem?'题干基本一致':'题干表述不同',sameType?null:'题型不同',sameCategory||!current.category||!other.category?null:'所属章节不同',answerComparable?(sameAnswers?'标准答案一致':'标准答案不同，必须分别记忆'):'暂不能自动判断答案是否一致'].filter(Boolean);

  return <section onCopy={privateMode?blockPrivateQuestionCopy:undefined} className={`rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 text-sm dark:border-blue-900/50 dark:bg-blue-950/20 ${privateMode?'select-none':''}`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-200">
        <GitCompareArrows size={16} aria-hidden="true" className="text-blue-600 dark:text-blue-400"/>
        <span>异同点对比</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        <span className={`rounded-lg px-2 py-0.5 ${answerComparable?(sameAnswers?'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300':'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'):'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
          {answerComparable?(sameAnswers?'标准答案一致':'标准答案不同'):'答案待核对'}
        </span>
        <span className="rounded-lg bg-white/80 px-2 py-0.5 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
          {sameType?'题型相同':'题型不同'}
        </span>
        {(current.category&&other.category)&&(
          <span className="rounded-lg bg-white/80 px-2 py-0.5 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            {sameCategory?'同章节':'跨章节'}
          </span>
        )}
      </div>
    </div>
    <div className="mt-2.5 space-y-1.5 text-slate-700 dark:text-slate-300">
      <p className="leading-relaxed"><strong>相同点：</strong>{similarities.length?similarities.join('；'):'系统识别为相关题目，建议结合题干与解析核对共同考点。'}</p>
      <p className="leading-relaxed"><strong>差异：</strong>{differences.join('；')}。</p>
    </div>
    {sameStem&&answerComparable&&!sameAnswers&&<p role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-100/90 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">注意：题干相同但标准答案不同。请核对题库版本或教师修订；系统只集中展示，不合并两道题的答案和掌握记录。</p>}
    {hasTextDiff&&(
      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
        <span className={`font-semibold ${diffUnderlineClass}`}>下划线</span>
        <span>已用下划线标出两题题干或选项的差异处</span>
      </p>
    )}
    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">相似题集中学习不代表答案相同，每道题仍独立记录学习进度。</p>
  </section>;
}

function CompareDialog({current,bank,privateBankProvider,chapterOptions,brushedIds,favoriteIds,selectedIndices,attemptHistory,onClose,onTrialUnlock}){
  const {panelRef:ref,close}=useModalExit();
  const bodyRef=useRef(null);
  const detailContainerRef=useRef(null);
  const targetPreviewRef=useRef(null);
  const savedScrollTopRef=useRef(0);
  const returnCardKeyRef=useRef(null);
  const cardTransitionSeqRef=useRef(0);
  const searchSeqRef=useRef(0);
  const all=useMemo(()=>Object.values(bank||{}).flat().filter(q=>q?.id),[bank]);
  const candidates=useMemo(()=>all.filter(q=>q.id!==current.id),[all,current.id]);
  const localGroup=useMemo(()=>{
    if(privateBankProvider)return [];
    const group=orderedSimilarQuestionGroups(all).find(indices=>indices.length>1&&indices.some(index=>all[index]?.id===current.id));
    return group?group.filter(index=>all[index]?.id!==current.id).map(index=>all[index]).filter(Boolean):[];
  },[all,current.id,privateBankProvider]);
  const groupKey=privateBankProvider&&typeof privateBankProvider.similarGroup==='function'?current.id:null;
  const [remoteGroupState,setRemoteGroupState]=useState({key:null,rows:[]});
  useEffect(()=>{
    if(!groupKey)return;
    let active=true;
    privateBankProvider.similarGroup(current.id)
      .then(rows=>{if(active)setRemoteGroupState({key:groupKey,rows:Array.isArray(rows)?rows:[]});})
      .catch(()=>{if(active)setRemoteGroupState({key:groupKey,rows:[]});});
    return ()=>{active=false;};
  },[privateBankProvider,current.id,groupKey]);
  const groupLoading=Boolean(groupKey)&&remoteGroupState.key!==groupKey;
  const remoteGroup=remoteGroupState.key===groupKey?remoteGroupState.rows:[];
  const groupQuestions=privateBankProvider?remoteGroup:localGroup;
  const localSuggestions=useMemo(()=>recommendRelatedQuestions(current,candidates,5,{selectedIndices,brushedIds,attemptHistory}),[current,candidates,selectedIndices,brushedIds,attemptHistory]);
  const [remoteSuggestionsState,setRemoteSuggestionsState]=useState({key:null,rows:[]});
  const selectedIndicesKey=selectedIndices.join(',');
  const brushedIdsKey=[...brushedIds].join(',');
  const attemptHistoryKey=attemptHistory.map(item=>[item.id,item.questionId,item.timestamp,item.isCorrect].join(':')).join('|');
  const suggestionsKey=privateBankProvider?[current.id,selectedIndicesKey,brushedIdsKey,attemptHistoryKey].join('::'):null;
  useEffect(()=>{
    if(!suggestionsKey||!privateBankProvider)return;
    let active=true;
    privateBankProvider.related({questionId:current.id,selectedIndices,brushedIds:[...brushedIds],attemptHistory:attemptHistory.map(item=>({questionId:item.questionId,action:item.action,isCorrect:item.isCorrect,objectiveCorrect:item.objectiveCorrect,timestamp:item.timestamp}))})
      .then(rows=>{if(active)setRemoteSuggestionsState({key:suggestionsKey,rows:Array.isArray(rows)?rows:[]});})
      .catch(()=>{if(active)setRemoteSuggestionsState({key:suggestionsKey,rows:[]});});
    return ()=>{active=false;};
    // 使用稳定的键值依赖，避免对象/Set 引用变化导致重复请求私有题库 Worker。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[privateBankProvider,current.id,suggestionsKey]);
  const suggestionsLoading=Boolean(suggestionsKey)&&remoteSuggestionsState.key!==suggestionsKey;
  const remoteSuggestions=remoteSuggestionsState.key===suggestionsKey?remoteSuggestionsState.rows:[];
  const suggestions=privateBankProvider?remoteSuggestions:localSuggestions;
  const chapters=chapterOptions?.length?chapterOptions:[...new Map(all.filter(q=>q.lectureId!=null).map(q=>[q.lectureId,{id:q.lectureId,name:q.category||String(q.lectureId)}])).values()];
  const [keyword,setKeyword]=useState(''),[filters,setFilters]=useState(defaultSearchFilters),[results,setResults]=useState([]),[searched,setSearched]=useState(false),[searching,setSearching]=useState(false),[detail,setDetail]=useState(null);

  useLayoutEffect(()=>{
    const d=ref.current;
    if(!d)return;
    if(!d.open)d.showModal();
    return()=>{if(d.open)d.close();};
  },[ref]);

  // Safari 等不支持 closedby="any" 的浏览器点击遮罩区域时手动触发关闭。
  const handleBackdropClick=(event)=>{
    if('closedBy' in HTMLDialogElement.prototype)return;
    const d=ref.current;
    if(!d||event.target!==d)return;
    const rect=d.getBoundingClientRect();
    const inside=rect.top<=event.clientY&&event.clientY<=rect.top+rect.height&&rect.left<=event.clientX&&event.clientX<=rect.left+rect.width;
    if(!inside)close(onClose,{shared:true});
  };

  function openDetail(item,triggerEl,scope){
    if(!item)return;
    savedScrollTopRef.current=bodyRef.current?bodyRef.current.scrollTop:0;
    returnCardKeyRef.current=`${scope}:${item.id}`;
    if(!document.startViewTransition||!motionAllowed()||!triggerEl){
      setDetail(item);
      requestAnimationFrame(()=>{if(bodyRef.current)bodyRef.current.scrollTop=0;});
      return;
    }
    const seq=++cardTransitionSeqRef.current;
    setCompareTransitionClasses(true);
    triggerEl.style.viewTransitionName='compare-card';
    const transition=document.startViewTransition(()=>{
      flushSync(()=>{
        triggerEl.style.viewTransitionName='';
        setDetail(item);
      });
      if(bodyRef.current)bodyRef.current.scrollTop=0;
      if(detailContainerRef.current)detailContainerRef.current.style.animation='none';
      if(targetPreviewRef.current)targetPreviewRef.current.style.viewTransitionName='compare-card';
    });
    transition.finished.catch(()=>{}).finally(()=>{
      triggerEl.style.viewTransitionName='';
      if(targetPreviewRef.current)targetPreviewRef.current.style.viewTransitionName='';
      if(seq===cardTransitionSeqRef.current)setCompareTransitionClasses(false);
    });
  }

  function closeDetail(){
    const sourceCard=targetPreviewRef.current;
    if(!document.startViewTransition||!motionAllowed()||!sourceCard){
      setDetail(null);
      requestAnimationFrame(()=>{
        if(bodyRef.current)bodyRef.current.scrollTop=savedScrollTopRef.current;
      });
      return;
    }
    const seq=++cardTransitionSeqRef.current;
    setCompareTransitionClasses(true);
    sourceCard.style.viewTransitionName='compare-card';
    const transition=document.startViewTransition(()=>{
      flushSync(()=>{
        sourceCard.style.viewTransitionName='';
        setDetail(null);
      });
      if(bodyRef.current)bodyRef.current.scrollTop=savedScrollTopRef.current;
      const key=returnCardKeyRef.current;
      if(key&&bodyRef.current){
        const cards=[...bodyRef.current.querySelectorAll('[data-qbank-compare-card]')];
        const hosts=[...bodyRef.current.querySelectorAll('[data-qbank-compare-host]')];
        const targetCard=cards.find(el=>el.dataset.qbankCompareCard===key)
          ||hosts.find(el=>el.dataset.qbankCompareHost===key);
        if(targetCard)targetCard.style.viewTransitionName='compare-card';
      }
    });
    transition.finished.catch(()=>{}).finally(()=>{
      if(sourceCard)sourceCard.style.viewTransitionName='';
      bodyRef.current?.querySelectorAll('[data-qbank-compare-card],[data-qbank-compare-host]').forEach(el=>{
        el.style.viewTransitionName='';
      });
      if(seq===cardTransitionSeqRef.current)setCompareTransitionClasses(false);
    });
  }

  async function search(){
    const seq=++searchSeqRef.current;
    setSearched(true);
    setSearching(true);
    setResults([]);
    try{
      const next=privateBankProvider
        ?await privateBankProvider.search({keyword,filters,brushedIds:[...brushedIds],favoriteIds:[...favoriteIds]})
        :searchQuestionBank(all,keyword,filters,brushedIds,favoriteIds);
      if(seq===searchSeqRef.current)setResults(next);
    }catch{
      if(seq===searchSeqRef.current)setResults([]);
    }finally{
      if(seq===searchSeqRef.current)setSearching(false);
    }
  }

  const pairDiff=useMemo(()=>
    detail&&detail.id!==current.id
      ? diffQuestionPair(current,detail,formatNonChoiceAnswer)
      : null,
  [current,detail]);

  const hasGroupSection=groupQuestions.length>0||groupLoading;
  const hasSuggestionSection=suggestions.length>0||suggestionsLoading||Boolean(onTrialUnlock);
  const twoColRecommendations=hasGroupSection&&hasSuggestionSection;
  const suggestionBasis=suggestions.some(x=>x.matched)
    ?'优先匹配本次错选'
    :suggestions.some(x=>x.historicalCount)
      ?'根据历史错选推荐'
      :'本地相似度推荐';

  return <dialog
    ref={ref}
    data-qbank-compare-dialog
    aria-label="题库搜索与易混题对比"
    closedby="any"
    onClick={handleBackdropClick}
    className="qbank-modal-panel qbank-native-dialog qbank-compare-dialog m-0 h-[100dvh] w-full max-w-none max-h-none overflow-hidden rounded-none border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:rounded-card sm:border sm:border-slate-200/80 dark:bg-slate-900 dark:text-slate-100 sm:dark:border-slate-700/80"
    onCancel={e=>{e.preventDefault();close(onClose,{shared:true});}}
  >
    <div className="flex h-full max-h-full flex-col overflow-hidden sm:max-h-[90dvh]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 bg-white pb-3.5 pl-[calc(1rem+var(--qbank-safe-left))] pr-[calc(1rem+var(--qbank-safe-right))] pt-[calc(0.875rem+var(--qbank-safe-top))] sm:px-6 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          {detail?(
            <button type="button" className={ICON_BUTTON} aria-label="返回搜索结果" onClick={closeDetail}>
              <ArrowLeft size={18} aria-hidden="true"/>
            </button>
          ):(
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Search size={18} aria-hidden="true"/>
            </div>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg dark:text-slate-50">
              {detail?(detail.id===current.id?'题目详情':'题目对比'):'题库搜索与易混题'}
            </h2>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {detail
                ?(detail.id===current.id?'查看完整题干、答案与解析':'并排核对题干、标准答案与解析')
                :'仅查看与对比，不影响当前作答或学习进度'}
            </p>
          </div>
        </div>
        <button type="button" aria-label="关闭题库搜索" onClick={()=>close(onClose,{shared:true})} className={ICON_BUTTON}>
          <X size={20} aria-hidden="true"/>
        </button>
      </header>

      <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(1rem+var(--qbank-safe-bottom))] pl-[calc(1rem+var(--qbank-safe-left))] pr-[calc(1rem+var(--qbank-safe-right))] pt-4 sm:p-6">
        {detail?(
          <div ref={detailContainerRef} key={detail.id} className="animate-enter space-y-4">
            {detail.id!==current.id&&<ComparisonSummary current={current} other={detail} privateMode={!!privateBankProvider} hasTextDiff={Boolean(pairDiff?.hasAnyDiff)}/>}
            <div className={detail.id===current.id?'grid gap-4':'grid gap-4 md:grid-cols-2'}>
              <Preview
                privateMode={!!privateBankProvider}
                question={current}
                label="当前题目"
                tone="current"
                cardRef={detail.id===current.id?targetPreviewRef:null}
                diff={pairDiff?{stem:pairDiff.stemA,options:pairDiff.optionsA,answer:pairDiff.answerA}:null}
              />
              {detail.id!==current.id&&(
                <Preview
                  privateMode={!!privateBankProvider}
                  question={detail}
                  label="对比题目"
                  tone="compare"
                  cardRef={targetPreviewRef}
                  diff={pairDiff?{stem:pairDiff.stemB,options:pairDiff.optionsB,answer:pairDiff.answerB}:null}
                />
              )}
            </div>
          </div>
        ):(
          <div className="space-y-5">
            <div className="space-y-3">
              <DashboardSearchPanel
                embedded
                open
                searching={searching}
                currentQuestionId={current.id}
                scrollRootRef={bodyRef}
                searchKeyword={keyword}
                setSearchKeyword={setKeyword}
                searchFilters={filters}
                setSearchFilters={setFilters}
                chapterOptions={chapters}
                performSearch={search}
                searchResults={results}
                showSearchResults={searched}
                setSearchResults={setResults}
                setShowSearchResults={setSearched}
                openSearchQuestion={(param,triggerEl)=>openDetail(typeof param==='number'?results[param]:param,triggerEl,'search')}
                favoriteIds={favoriteIds}
                privateBankProvider={privateBankProvider}
              />
              {onTrialUnlock&&<PrivateBankUnlockGate label="解锁全部题库，获取更多搜索结果" onUnlock={()=>{close(onClose,{shared:true});onTrialUnlock({mode:'search',keyword,filters,questionId:current.id});}}/>}
            </div>

            <div className={`space-y-4 ${searched?'border-t border-slate-100 pt-5 dark:border-slate-800':''}`}>
              {!hasGroupSection&&(
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <Layers size={14} aria-hidden="true" className="shrink-0 text-slate-400"/>
                    <span>同组学习：当前题目暂未检测到达到聚类阈值的同组相似题</span>
                  </div>
                  {onTrialUnlock&&<PrivateBankUnlockGate label="解锁全部题库，查看完整相似题组" onUnlock={()=>{close(onClose,{shared:true});onTrialUnlock({mode:'related',questionId:current.id});}}/>}
                </div>
              )}

              <div className={twoColRecommendations?'grid grid-cols-1 gap-5 lg:grid-cols-2':'space-y-5'}>
                {hasGroupSection&&(
                  <section className="space-y-2.5" aria-label="同组相似题">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Layers size={15} aria-hidden="true" className="text-indigo-600 dark:text-indigo-400"/>
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">同组学习</h3>
                      </div>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                        {groupLoading?'加载中...':`${groupQuestions.length+1} 题`}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      这些题目会在背题和智能学习中优先集中安排，点击可并排核对。
                    </p>
                    {groupLoading?(
                      <div className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-200 px-3.5 py-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        <Loader2 size={14} aria-hidden="true" className="animate-spin text-indigo-600 dark:text-indigo-400"/>
                        <span>正在加载同组相似题...</span>
                      </div>
                    ):(
                      <div className="space-y-2">
                        {groupQuestions.map(question=>(
                          <RelatedSuggestion
                            key={question.id}
                            suggestion={{question,reason:'同组相似题'}}
                            provider={privateBankProvider}
                            scrollRef={bodyRef}
                            onOpen={(item,triggerEl)=>openDetail(item,triggerEl,'group')}
                            variant="group"
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                <section className="space-y-2.5" aria-label="可能混淆的题目">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles size={15} aria-hidden="true" className="text-amber-500"/>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">可能混淆的题目</h3>
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {suggestionsLoading?'分析中...':suggestionBasis}
                    </span>
                  </div>
                  {suggestionsLoading?(
                    <div className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-200 px-3.5 py-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      <Loader2 size={14} aria-hidden="true" className="animate-spin text-blue-600 dark:text-blue-400"/>
                      <span>正在匹配易混题目...</span>
                    </div>
                  ):suggestions.length?(
                    <div className="space-y-2">
                      {suggestions.map(suggestion=>(
                        <RelatedSuggestion
                          key={suggestion.question.id}
                          suggestion={suggestion}
                          provider={privateBankProvider}
                          scrollRef={bodyRef}
                          onOpen={(item,triggerEl)=>openDetail(item,triggerEl,'suggestion')}
                        />
                      ))}
                    </div>
                  ):(
                    <p className="rounded-2xl border border-dashed border-slate-200 px-3.5 py-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      暂无足够相似的题目，可使用上方关键词搜索。
                    </p>
                  )}
                  {onTrialUnlock&&<PrivateBankUnlockGate label="解锁全部题库，发现更多相似题目" onUnlock={()=>{close(onClose,{shared:true});onTrialUnlock({mode:'related',questionId:current.id});}}/>}
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </dialog>;
}

export function QuestionCompare({current,bank,privateBankProvider,chapterOptions,brushedIds=empty,favoriteIds=empty,selectedIndices=[],attemptHistory=[],disabled=false,onTrialUnlock}){
  const [open,setOpen]=useState(false);
  const [prevDisabled,setPrevDisabled]=useState(disabled);
  const triggerRef=useRef(null);
  const modalTransitionSeqRef=useRef(0);
  if(disabled!==prevDisabled){
    setPrevDisabled(disabled);
    if(disabled)setOpen(false);
  }

  function openModal(buttonEl){
    if(disabled)return;
    const trigger=buttonEl||triggerRef.current;
    if(trigger)triggerRef.current=trigger;
    if(!document.startViewTransition||!motionAllowed()||!trigger){
      setOpen(true);
      return;
    }
    const seq=++modalTransitionSeqRef.current;
    setCompareTransitionClasses(true);
    trigger.style.viewTransitionName='modal';
    const transition=document.startViewTransition(()=>{
      flushSync(()=>{
        trigger.style.viewTransitionName='';
        setOpen(true);
      });
      const dialogEl=document.querySelector('[data-qbank-compare-dialog]');
      if(dialogEl){
        dialogEl.style.viewTransitionName='modal';
        dialogEl.style.animation='none';
      }
    });
    transition.finished.catch(()=>{}).finally(()=>{
      trigger.style.viewTransitionName='';
      const dialogEl=document.querySelector('[data-qbank-compare-dialog]');
      if(dialogEl)dialogEl.style.viewTransitionName='';
      if(seq===modalTransitionSeqRef.current)setCompareTransitionClasses(false);
    });
  }

  function closeModal(){
    const dialogEl=document.querySelector('[data-qbank-compare-dialog]');
    const trigger=triggerRef.current;
    if(!document.startViewTransition||!motionAllowed()||!dialogEl){
      setOpen(false);
      return;
    }
    const seq=++modalTransitionSeqRef.current;
    setCompareTransitionClasses(true);
    dialogEl.style.viewTransitionName='modal';
    const transition=document.startViewTransition(()=>{
      flushSync(()=>{
        setOpen(false);
        if(trigger&&document.contains(trigger)){
          trigger.style.viewTransitionName='modal';
        }
      });
    });
    transition.finished.catch(()=>{}).finally(()=>{
      if(trigger)trigger.style.viewTransitionName='';
      if(dialogEl)dialogEl.style.viewTransitionName='';
      if(seq===modalTransitionSeqRef.current)setCompareTransitionClasses(false);
    });
  }

  return <>
    <button ref={triggerRef} type="button" data-question-compare aria-label="题库搜索 / 易混题" title={disabled?'作答后可搜索题库 / 对比易混题':'题库搜索 / 易混题'} disabled={disabled} className={buttonClass+' disabled:opacity-40 disabled:cursor-not-allowed'} onClick={e=>openModal(e.currentTarget)}><Search size={15} aria-hidden="true"/><span className="hidden sm:inline">搜题</span></button>
    {open&&!disabled&&<CompareDialog onTrialUnlock={onTrialUnlock} current={current} bank={bank} privateBankProvider={privateBankProvider} chapterOptions={chapterOptions} brushedIds={brushedIds} favoriteIds={favoriteIds} selectedIndices={selectedIndices} attemptHistory={attemptHistory} onClose={closeModal}/>}
  </>;
}
