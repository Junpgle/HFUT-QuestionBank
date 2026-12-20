import {useMemo,useRef,useState} from 'react';
import {ArrowLeftRight,CheckCircle2,Loader2,Search,ShieldCheck,Trash2,X} from 'lucide-react';
import {useLazyPrivateQuestion} from '../utils/useLazyPrivateQuestion.js';
import {formatDisplayQuestionId} from '../utils/questionId.js';
import {
  computeStemSimilarity,
  detectManualAnswerChanged,
  filterUpdatePreviewItems,
  formatQuestionAnswer,
  questionTypeLabel
} from '../utils/privateBankUpdatePreview.js';

const PAGE_SIZE=30;
const EMPTY_ROWS=[];
const getNewRowIndex=row=>Number.isInteger(row?.incomingIndex)?row.incomingIndex:Math.max(0,Number(row?.number)-1);

function OldQuestionAnswerDiff({previewWorker,previousId,newQuestion,scrollRootRef}){
  const {hostRef,question:oldQuestion,error,retry}=useLazyPrivateQuestion(previewWorker,previousId,scrollRootRef);
  return <div ref={hostRef} className="mt-2 space-y-1 rounded-lg bg-amber-50/70 px-2.5 py-2 text-[0.6875rem] dark:bg-amber-950/25">
    {!oldQuestion&&!error&&<p className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300"><Loader2 size={12} className="animate-spin"/>正在从独立 Worker 读取旧版答案…</p>}
    {error&&<div className="flex items-center justify-between gap-2 text-red-600 dark:text-red-400">
      <span>读取旧版答案失败：{error}</span>
      <button type="button" onClick={retry} className="shrink-0 rounded border border-red-300 px-2 py-0.5 text-[0.625rem] font-semibold">重试</button>
    </div>}
    {oldQuestion&&<>
      <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-slate-700 dark:text-slate-200">旧版答案：</span>{formatQuestionAnswer(oldQuestion)}</p>
      <p className="text-amber-800 dark:text-amber-200"><span className="font-semibold">新版答案：</span>{formatQuestionAnswer(newQuestion)}</p>
    </>}
  </div>;
}

function QuestionOptionsDetail({question}){
  const type=String(question?.type||'').trim();
  const options=Array.isArray(question?.options)?question.options:[];
  const answerSet=new Set((Array.isArray(question?.rawAnswer)?question.rawAnswer:[]).map(Number));
  if(type==='fill'||type==='big'){
    return <div className="space-y-1 text-[0.6875rem]">
      <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-slate-700 dark:text-slate-200">参考答案：</span>{formatQuestionAnswer(question)}</p>
      {question?.explanation&&<p className="text-slate-500 dark:text-slate-400"><span className="font-semibold text-slate-600 dark:text-slate-300">解析：</span>{question.explanation}</p>}
    </div>;
  }
  return <div className="space-y-1.5 text-[0.6875rem]">
    {options.length>0&&<ul className="space-y-1">
      {options.map((option,index)=>{
        const isAnswer=answerSet.has(index);
        const letter=index<26?String.fromCharCode(65+index):String(index+1);
        return <li key={index} className={'rounded-md px-2 py-1 '+(isAnswer?'bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300':'bg-slate-50 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300')}>
          {type==='judgment'?option:`${letter}. ${option}`}{isAnswer?'（答案）':''}
        </li>;
      })}
    </ul>}
    <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-slate-700 dark:text-slate-200">答案：</span>{formatQuestionAnswer(question)}</p>
    {question?.explanation&&<p className="text-slate-500 dark:text-slate-400"><span className="font-semibold text-slate-600 dark:text-slate-300">解析：</span>{question.explanation}</p>}
  </div>;
}

function getRowSpecialBadge(row){
  if(row.status==='ambiguous')return {text:'匹配歧义',className:'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'};
  if(row.status==='unmatchable')return {text:'无法匹配',className:'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'};
  if(row.answerChanged)return {text:'答案修订',className:'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'};
  if(row.mergedPreviousIds?.length)return {text:`合并 ${row.mergedPreviousIds.length} 题`,className:'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'};
  if(row.status==='new')return {text:'新增',className:'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'};
  return null;
}

function IncomingQuestionRow({row,previewWorker,scrollRootRef}){
  const [expanded,setExpanded]=useState(false);
  const badge=getRowSpecialBadge(row);
  const idText=!row.previousId
    ?`新 ID：${formatDisplayQuestionId(row.nextId)}`
    :row.previousId===row.nextId
      ?`保留 ID：${formatDisplayQuestionId(row.nextId)}`
      :`${formatDisplayQuestionId(row.previousId)} → ${formatDisplayQuestionId(row.nextId)}`;

  return <article className="px-3 py-2.5">
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[0.6875rem] text-slate-500 dark:text-slate-400">
        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">#{row.number}</span>
        <span aria-hidden="true">·</span>
        <span>{questionTypeLabel(row.type)}</span>
        {row.category&&<>
          <span aria-hidden="true">·</span>
          <span className="max-w-[12rem] truncate">{row.category}</span>
        </>}
        {badge&&<span className={'rounded px-1.5 py-0.5 text-[0.625rem] font-semibold '+badge.className}>{badge.text}</span>}
        {row.manual&&<span className="rounded bg-violet-50 px-1.5 py-0.5 text-[0.625rem] font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">人工指定</span>}
        {row.ignoredDe&&<span className="rounded bg-sky-50 px-1.5 py-0.5 text-[0.625rem] font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">忽略「的」</span>}
      </div>
      <button type="button" onClick={()=>setExpanded(value=>!value)} aria-expanded={expanded} className="shrink-0 rounded-md px-2 py-0.5 text-[0.6875rem] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200">
        {expanded?'收起':'详情'}
      </button>
    </div>
    <p className={'mt-1 text-xs leading-relaxed text-slate-800 dark:text-slate-100 '+(expanded?'':'line-clamp-2')}>{row.stem||'（题干为空）'}</p>
    <p className="mt-1 break-all font-mono text-[0.625rem] text-slate-400 dark:text-slate-500">{idText}</p>
    {row.mergedPreviousIds?.length>0&&<p className="mt-0.5 break-all font-mono text-[0.625rem] text-emerald-700 dark:text-emerald-400">
      合并旧 ID：{row.mergedPreviousIds.map(formatDisplayQuestionId).join(', ')}
    </p>}
    {expanded&&<div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
      <QuestionOptionsDetail question={{type:row.type,options:row.options,rawAnswer:row.rawAnswer,explanation:row.explanation}}/>
      {row.answerChanged&&row.previousId&&previewWorker&&<OldQuestionAnswerDiff previewWorker={previewWorker} previousId={row.previousId} newQuestion={{type:row.type,options:row.options,rawAnswer:row.rawAnswer}} scrollRootRef={scrollRootRef}/>}
    </div>}
  </article>;
}

function UnmatchedOldQuestionRow({row,previewWorker,scrollRootRef}){
  const [expanded,setExpanded]=useState(false);
  const {hostRef,question,error,retry}=useLazyPrivateQuestion(previewWorker,row.oldId,scrollRootRef);
  return <article ref={hostRef} className="px-3 py-2.5">
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[0.6875rem] text-slate-500 dark:text-slate-400">
        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">旧 #{row.oldNumber}</span>
        <span aria-hidden="true">·</span>
        <span>{questionTypeLabel(row.type)}</span>
        {row.category&&<>
          <span aria-hidden="true">·</span>
          <span className="max-w-[12rem] truncate">{row.category}</span>
        </>}
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">进度不迁移</span>
      </div>
      <button type="button" onClick={()=>setExpanded(value=>!value)} disabled={!question} aria-expanded={expanded} className="shrink-0 rounded-md px-2 py-0.5 text-[0.6875rem] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200">
        {expanded?'收起':'详情'}
      </button>
    </div>
    {!question&&!error&&<p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500"><Loader2 size={12} className="animate-spin"/>正在从独立 Worker 读取旧题内容…</p>}
    {error&&<div className="mt-1 flex items-center justify-between gap-2 text-xs text-red-600 dark:text-red-400">
      <span>读取旧题失败：{error}</span>
      <button type="button" onClick={retry} className="shrink-0 rounded border border-red-300 px-2 py-0.5 text-[0.6875rem] font-semibold">重试</button>
    </div>}
    {question&&<p className={'mt-1 text-xs leading-relaxed text-slate-800 dark:text-slate-100 '+(expanded?'':'line-clamp-2')}>{question.question||'（题干为空）'}</p>}
    <p className="mt-1 break-all font-mono text-[0.625rem] text-slate-400 dark:text-slate-500">旧 ID：{formatDisplayQuestionId(row.oldId)}</p>
    {expanded&&question&&<div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
      <QuestionOptionsDetail question={question}/>
    </div>}
  </article>;
}

function CompareOldRow({row,selected,onSelect,previewWorker,scrollRootRef}){
  const [expanded,setExpanded]=useState(false);
  const {hostRef,question,error,retry}=useLazyPrivateQuestion(previewWorker,row.oldId,scrollRootRef);
  return <article ref={hostRef} className={'p-2.5 transition '+(selected?'bg-indigo-50/70 ring-1 ring-inset ring-indigo-400 dark:bg-indigo-950/35 dark:ring-indigo-600':'hover:bg-slate-50/80 dark:hover:bg-slate-800/30')}>
    <div className="flex items-center justify-between gap-1.5">
      <button type="button" onClick={()=>onSelect(row,question)} aria-pressed={selected} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-left text-[0.6875rem] text-slate-500 dark:text-slate-400">
        <span className={'rounded px-1.5 py-0.5 font-semibold tabular-nums '+(selected?'bg-indigo-600 text-white':'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200')}>旧 #{row.oldNumber}</span>
        <span>{questionTypeLabel(row.type)}</span>
        {row.category&&<span className="max-w-[9rem] truncate">· {row.category}</span>}
        <span className={'font-semibold '+(selected?'text-indigo-700 dark:text-indigo-300':'text-indigo-600 dark:text-indigo-400')}>{selected?'已选':'选择'}</span>
      </button>
      <button type="button" onClick={()=>setExpanded(value=>!value)} disabled={!question} aria-expanded={expanded} className="shrink-0 rounded px-1.5 py-0.5 text-[0.625rem] font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800">
        {expanded?'收起':'选项'}
      </button>
    </div>
    <button type="button" onClick={()=>onSelect(row,question)} className="mt-1 block w-full text-left">
      {!question&&!error&&<span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500"><Loader2 size={12} className="animate-spin"/>读取中…</span>}
      {question&&<span className={'block text-xs leading-relaxed text-slate-800 dark:text-slate-100 '+(expanded?'':'line-clamp-2')}>{question.question||'（题干为空）'}</span>}
      <span className="mt-1 block break-all font-mono text-[0.625rem] text-slate-400 dark:text-slate-500">{formatDisplayQuestionId(row.oldId)}</span>
    </button>
    {error&&<div className="mt-1 flex items-center justify-between gap-2 text-[0.6875rem] text-red-600 dark:text-red-400">
      <span>读取失败：{error}</span>
      <button type="button" onClick={retry} className="shrink-0 rounded border border-red-300 px-1.5 py-0.5 text-[0.625rem] font-semibold">重试</button>
    </div>}
    {expanded&&question&&<div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
      <QuestionOptionsDetail question={question}/>
    </div>}
  </article>;
}

function CompareNewRow({row,selected,similarity,onSelect}){
  const [expanded,setExpanded]=useState(false);
  const showHint=similarity>=0.35;
  return <article className={'p-2.5 transition '+(selected?'bg-indigo-50/70 ring-1 ring-inset ring-indigo-400 dark:bg-indigo-950/35 dark:ring-indigo-600':'hover:bg-slate-50/80 dark:hover:bg-slate-800/30')}>
    <div className="flex items-center justify-between gap-1.5">
      <button type="button" onClick={()=>onSelect(row)} aria-pressed={selected} className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-left text-[0.6875rem] text-slate-500 dark:text-slate-400">
        <span className={'rounded px-1.5 py-0.5 font-semibold tabular-nums '+(selected?'bg-indigo-600 text-white':'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200')}>新 #{row.number}</span>
        <span>{questionTypeLabel(row.type)}</span>
        {row.category&&<span className="max-w-[9rem] truncate">· {row.category}</span>}
        {showHint&&<span className="rounded bg-amber-50 px-1.5 py-0.5 text-[0.625rem] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">相似 {Math.round(similarity*100)}%</span>}
        <span className={'font-semibold '+(selected?'text-indigo-700 dark:text-indigo-300':'text-indigo-600 dark:text-indigo-400')}>{selected?'已选':'选择'}</span>
      </button>
      <button type="button" onClick={()=>setExpanded(value=>!value)} aria-expanded={expanded} className="shrink-0 rounded px-1.5 py-0.5 text-[0.625rem] font-medium text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
        {expanded?'收起':'选项'}
      </button>
    </div>
    <button type="button" onClick={()=>onSelect(row)} className="mt-1 block w-full text-left">
      <span className={'block text-xs leading-relaxed text-slate-800 dark:text-slate-100 '+(expanded?'':'line-clamp-2')}>{row.stem||'（题干为空）'}</span>
    </button>
    {expanded&&<div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
      <QuestionOptionsDetail question={{type:row.type,options:row.options,rawAnswer:row.rawAnswer,explanation:row.explanation}}/>
    </div>}
  </article>;
}

function SelectedOldAnswerFallback({previewWorker,oldId,newQuestion}){
  const {hostRef,question}=useLazyPrivateQuestion(previewWorker,oldId,null);
  return <div ref={hostRef} className="grid grid-cols-1 gap-2 rounded-lg bg-white/80 p-2 text-[0.6875rem] dark:bg-slate-900/70 sm:grid-cols-2">
    <p className="text-slate-600 dark:text-slate-300">
      <span className="font-semibold text-slate-700 dark:text-slate-200">旧题答案：</span>
      {question?formatQuestionAnswer(question):'读取中…'}
    </p>
    <p className="text-slate-600 dark:text-slate-300">
      <span className="font-semibold text-slate-700 dark:text-slate-200">新题答案：</span>
      {formatQuestionAnswer(newQuestion)}
    </p>
  </div>;
}

function PaginatedQuestionList({items,isUnmatchedOld,searchPlaceholder,previewWorker,scrollRootRef}){
  const [keyword,setKeyword]=useState('');
  const [visibleCount,setVisibleCount]=useState(PAGE_SIZE);
  const filtered=useMemo(()=>filterUpdatePreviewItems(items,keyword),[items,keyword]);
  const visibleItems=filtered.slice(0,visibleCount);
  const remaining=Math.max(0,filtered.length-visibleItems.length);

  if(!items.length){
    return <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-400 dark:border-slate-800">暂无此类题目</p>;
  }

  return <div className="space-y-2.5">
    {items.length>10&&<div className="relative">
      <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"/>
      <input
        type="search"
        value={keyword}
        onChange={event=>{setKeyword(event.target.value);setVisibleCount(PAGE_SIZE);}}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="min-h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
      />
    </div>}
    {filtered.length===0
      ?<p className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400 dark:border-slate-800">没有符合“{keyword}”的题目</p>
      :<div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {visibleItems.map(item=>isUnmatchedOld
          ?<UnmatchedOldQuestionRow key={item.oldId} row={item} previewWorker={previewWorker} scrollRootRef={scrollRootRef}/>
          :<IncomingQuestionRow key={`${getNewRowIndex(item)}-${item.nextId}`} row={item} previewWorker={previewWorker} scrollRootRef={scrollRootRef}/>
        )}
      </div>}
    {remaining>0&&<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-[0.6875rem] text-slate-400">已显示 {visibleItems.length} / {filtered.length} 题</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={()=>setVisibleCount(count=>count+PAGE_SIZE)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[0.6875rem] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
          加载更多（剩余 {remaining} 题）
        </button>
        {remaining<=200&&<button type="button" onClick={()=>setVisibleCount(filtered.length)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[0.6875rem] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300">
          显示全部
        </button>}
      </div>
    </div>}
  </div>;
}

function ManualCompareSection({
  unmatchedOldRows,
  newQuestionRows,
  manualMappings,
  previewWorker,
  onAddManualMapping,
  onRemoveManualMapping,
  onToggleManualAnswerChanged,
  onClearManualMappings
}){
  const leftScrollRef=useRef(null);
  const [leftKeyword,setLeftKeyword]=useState('');
  const [rightKeyword,setRightKeyword]=useState('');
  const [leftVisibleCount,setLeftVisibleCount]=useState(PAGE_SIZE);
  const [rightVisibleCount,setRightVisibleCount]=useState(PAGE_SIZE);
  const [selectedOld,setSelectedOld]=useState(null);
  const [selectedNew,setSelectedNew]=useState(null);
  const [markAnswerChanged,setMarkAnswerChanged]=useState(false);

  const filteredOld=useMemo(()=>filterUpdatePreviewItems(unmatchedOldRows,leftKeyword),[unmatchedOldRows,leftKeyword]);
  const visibleOld=filteredOld.slice(0,leftVisibleCount);
  const remainingOld=Math.max(0,filteredOld.length-visibleOld.length);

  const filteredNew=useMemo(()=>{
    const base=filterUpdatePreviewItems(newQuestionRows,rightKeyword);
    const oldStem=selectedOld?.question?.question||'';
    const oldType=selectedOld?.row?.type||'';
    if(!oldStem){
      return base.map(row=>({row,similarity:0}));
    }
    return base
      .map((row,idx)=>({
        row,
        idx,
        similarity:computeStemSimilarity(oldStem,row.stem),
        sameType:Boolean(oldType&&row.type===oldType)
      }))
      .sort((a,b)=>{
        const aHit=a.similarity>=0.35?1:0;
        const bHit=b.similarity>=0.35?1:0;
        if(aHit!==bHit)return bHit-aHit;
        if(aHit&&a.sameType!==b.sameType)return a.sameType?-1:1;
        if(Math.abs(a.similarity-b.similarity)>0.05)return b.similarity-a.similarity;
        return a.idx-b.idx;
      });
  },[newQuestionRows,rightKeyword,selectedOld]);
  const visibleNew=filteredNew.slice(0,rightVisibleCount);
  const remainingNew=Math.max(0,filteredNew.length-visibleNew.length);

  const activeOld=selectedOld&&unmatchedOldRows.some(item=>item.oldId===selectedOld.row.oldId)?selectedOld:null;
  const activeNew=selectedNew&&newQuestionRows.some(item=>getNewRowIndex(item)===getNewRowIndex(selectedNew))?selectedNew:null;

  const handleSelectOld=(row,loadedQuestion)=>{
    if(Boolean(activeOld)&&activeOld.row.oldId===row.oldId){
      setSelectedOld(null);
      return;
    }
    setSelectedOld({row,question:loadedQuestion||null});
    if(activeNew&&loadedQuestion){
      setMarkAnswerChanged(detectManualAnswerChanged(loadedQuestion,{
        type:activeNew.type,
        options:activeNew.options,
        rawAnswer:activeNew.rawAnswer
      }));
    }else if(activeNew){
      setMarkAnswerChanged(row.type!==activeNew.type);
    }
  };

  const handleSelectNew=row=>{
    if(Boolean(activeNew)&&getNewRowIndex(activeNew)===getNewRowIndex(row)){
      setSelectedNew(null);
      return;
    }
    setSelectedNew(row);
    if(activeOld?.question){
      setMarkAnswerChanged(detectManualAnswerChanged(activeOld.question,{
        type:row.type,
        options:row.options,
        rawAnswer:row.rawAnswer
      }));
    }else if(activeOld){
      setMarkAnswerChanged(activeOld.row.type!==row.type);
    }
  };

  const handleConfirmPair=()=>{
    if(!activeOld||!activeNew)return;
    onAddManualMapping?.({
      newIndex:getNewRowIndex(activeNew),
      oldId:activeOld.row.oldId,
      answerChanged:markAnswerChanged,
      oldNumber:activeOld.row.oldNumber,
      oldType:activeOld.row.type,
      oldCategory:activeOld.row.category,
      oldStem:activeOld.question?.question||'',
      newNumber:activeNew.number,
      newType:activeNew.type,
      newCategory:activeNew.category,
      newStem:activeNew.stem
    });
    setSelectedOld(null);
    setSelectedNew(null);
    setMarkAnswerChanged(false);
  };

  const typesDiffer=Boolean(activeOld&&activeNew&&activeOld.row.type!==activeNew.type);
  const bothSidesAvailable=unmatchedOldRows.length>0&&newQuestionRows.length>0;

  return <div className="space-y-3">
    {bothSidesAvailable&&<>
      {!activeOld&&!activeNew
        ?<p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
          点击左侧未匹配旧题与右侧新增题目即可配对迁移，继承原题 ID 与用户学习进度。
        </p>
        :<div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/20">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900">
              <span className="text-[0.625rem] font-semibold text-slate-400">已选旧题</span>
              <p className="mt-0.5 line-clamp-1 font-medium text-slate-800 dark:text-slate-100">
                {activeOld?`旧 #${activeOld.row.oldNumber} · ${activeOld.question?.question||formatDisplayQuestionId(activeOld.row.oldId)}`:'请在左侧选择一道旧题'}
              </p>
            </div>
            <div className="rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900">
              <span className="text-[0.625rem] font-semibold text-slate-400">已选新题</span>
              <p className="mt-0.5 line-clamp-1 font-medium text-slate-800 dark:text-slate-100">
                {activeNew?`新 #${activeNew.number} · ${activeNew.stem||'（题干为空）'}`:'请在右侧选择一道新题'}
              </p>
            </div>
          </div>
          {activeOld&&activeNew&&<>
            {activeOld.question
              ?<div className="grid grid-cols-1 gap-2 rounded-lg bg-white/80 p-2 text-[0.6875rem] dark:bg-slate-900/70 sm:grid-cols-2">
                <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-slate-700 dark:text-slate-200">旧题答案：</span>{formatQuestionAnswer(activeOld.question)}</p>
                <p className="text-slate-600 dark:text-slate-300"><span className="font-semibold text-slate-700 dark:text-slate-200">新题答案：</span>{formatQuestionAnswer(activeNew)}</p>
              </div>
              :<SelectedOldAnswerFallback previewWorker={previewWorker} oldId={activeOld.row.oldId} newQuestion={activeNew}/>}
            {typesDiffer&&<p className="text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300">
              题型不同（{questionTypeLabel(activeOld.row.type)} → {questionTypeLabel(activeNew.type)}），请确认是否为同一道题的改写版本。
            </p>}
          </>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {activeOld&&activeNew
              ?<label className="flex cursor-pointer items-center gap-1.5 text-[0.6875rem] text-slate-700 dark:text-slate-200">
                <input type="checkbox" checked={markAnswerChanged} onChange={event=>setMarkAnswerChanged(event.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/>
                <span>同时标记为答案修订（重置旧错题/掌握/背诵）</span>
              </label>
              :<span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">继续选择另一侧题目完成配对</span>}
            <div className="flex items-center gap-2">
              <button type="button" onClick={()=>{setSelectedOld(null);setSelectedNew(null);}} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">清除</button>
              {activeOld&&activeNew&&<button type="button" onClick={handleConfirmPair} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700"><ArrowLeftRight size={13}/>确认指定迁移</button>}
            </div>
          </div>
        </div>}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[0.6875rem] font-bold text-slate-700 dark:text-slate-200">
            <span>旧版未匹配（{unmatchedOldRows.length} 题）</span>
            {activeOld?.question&&<span className="font-normal text-indigo-600 dark:text-indigo-400">右侧已优先排列相似候选</span>}
          </div>
          {unmatchedOldRows.length>5&&<div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input type="search" value={leftKeyword} onChange={event=>{setLeftKeyword(event.target.value);setLeftVisibleCount(PAGE_SIZE);}} placeholder="筛选旧题编号、章节、题型或旧 ID…" aria-label="筛选旧题未匹配" className="min-h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"/>
          </div>}
          <div ref={leftScrollRef} className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {visibleOld.length
              ?visibleOld.map(row=><CompareOldRow key={row.oldId} row={row} selected={Boolean(activeOld)&&activeOld.row.oldId===row.oldId} onSelect={handleSelectOld} previewWorker={previewWorker} scrollRootRef={leftScrollRef}/>)
              :<p className="p-3 text-center text-xs text-slate-400">没有符合筛选条件的旧题</p>}
          </div>
          {remainingOld>0&&<button type="button" onClick={()=>setLeftVisibleCount(count=>count+PAGE_SIZE)} className="w-full rounded-lg border border-slate-200 py-1 text-[0.6875rem] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            加载更多旧题（剩余 {remainingOld} 题）
          </button>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[0.6875rem] font-bold text-slate-700 dark:text-slate-200">
            <span>新版未匹配（{newQuestionRows.length} 题）</span>
          </div>
          {newQuestionRows.length>5&&<div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input type="search" value={rightKeyword} onChange={event=>{setRightKeyword(event.target.value);setRightVisibleCount(PAGE_SIZE);}} placeholder="筛选新题编号、题干、选项或章节…" aria-label="筛选新版未匹配" className="min-h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"/>
          </div>}
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {visibleNew.length
              ?visibleNew.map(({row,similarity})=><CompareNewRow key={`${getNewRowIndex(row)}-${row.nextId}`} row={row} selected={Boolean(activeNew)&&getNewRowIndex(activeNew)===getNewRowIndex(row)} similarity={similarity} onSelect={handleSelectNew}/>)
              :<p className="p-3 text-center text-xs text-slate-400">没有符合筛选条件的新题</p>}
          </div>
          {remainingNew>0&&<button type="button" onClick={()=>setRightVisibleCount(count=>count+PAGE_SIZE)} className="w-full rounded-lg border border-slate-200 py-1 text-[0.6875rem] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
            加载更多新题（剩余 {remainingNew} 题）
          </button>}
        </div>
      </div>
    </>}

    {!bothSidesAvailable&&unmatchedOldRows.length===0&&newQuestionRows.length===0&&manualMappings.length>0&&(
      <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
        <CheckCircle2 size={14} className="shrink-0"/>
        <span>未匹配题目已全部配对完成，以下人工指定迁移将在确认更新后生效。</span>
      </div>
    )}

    {manualMappings.length>0&&<div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">已人工指定迁移（{manualMappings.length} 对）</span>
        {manualMappings.length>1&&<button type="button" onClick={onClearManualMappings} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.6875rem] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"><Trash2 size={11}/>清空全部</button>}
      </div>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {manualMappings.map(item=><div key={`${item.oldId}-${item.newIndex}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[0.6875rem]">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-semibold text-slate-800 dark:text-slate-100">
              旧 #{item.oldNumber} → 新 #{item.newNumber}
              <span className="ml-1.5 font-mono text-[0.625rem] font-normal text-slate-400">{formatDisplayQuestionId(item.oldId)}</span>
            </p>
            {(item.oldStem||item.newStem)&&<p className="line-clamp-1 text-slate-500 dark:text-slate-400">
              {item.oldStem&&item.newStem?`${item.oldStem} → ${item.newStem}`:(item.newStem||item.oldStem)}
            </p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={()=>onToggleManualAnswerChanged?.(item.newIndex)} className={'rounded-md px-2 py-0.5 text-[0.625rem] font-semibold transition '+(item.answerChanged?'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300':'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300')}>
              {item.answerChanged?'答案修订':'答案未变'}
            </button>
            <button type="button" onClick={()=>onRemoveManualMapping?.(item.newIndex)} className="rounded-md px-2 py-0.5 text-[0.625rem] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800">撤销</button>
          </div>
        </div>)}
      </div>
    </div>}
  </div>;
}

export function PrivateBankUpdatePreviewModal({
  pendingUpload,
  previewWorker,
  uploading,
  manualMappings=EMPTY_ROWS,
  onAddManualMapping,
  onRemoveManualMapping,
  onToggleManualAnswerChanged,
  onClearManualMappings,
  onCancel,
  onConfirm
}){
  const report=pendingUpload?.report;
  const scrollRootRef=useRef(null);
  const [migratableFilter,setMigratableFilter]=useState('all');
  const [activeTab,setActiveTab]=useState(()=>{
    if(!report)return 'migratable';
    const blocking=(report.ambiguousCount||0)+(report.unmatchableCount||0);
    const unmatched=(report.unmatchedOldRows?.length||0)+(report.newQuestionRows?.length||0);
    return blocking>0||unmatched>0?'unmatched':'migratable';
  });

  const migratableRows=useMemo(
    ()=>(report?.incomingRows||EMPTY_ROWS).filter(row=>row.status==='matched'),
    [report]
  );
  const ignoredDeCount=useMemo(
    ()=>migratableRows.filter(row=>row.ignoredDe).length,
    [migratableRows]
  );
  const filteredMigratableRows=useMemo(()=>{
    if(migratableFilter==='same')return report?.matchedSameAnswerRows||EMPTY_ROWS;
    if(migratableFilter==='answerChanged')return report?.answerChangedRows||EMPTY_ROWS;
    if(migratableFilter==='merged')return report?.mergedDuplicateRows||EMPTY_ROWS;
    if(migratableFilter==='ignoredDe')return migratableRows.filter(row=>row.ignoredDe);
    if(migratableFilter==='manual')return migratableRows.filter(row=>row.manual);
    return migratableRows;
  },[migratableFilter,migratableRows,report]);

  if(!pendingUpload||!report)return null;

  const blockingTotal=(report.ambiguousCount||0)+(report.unmatchableCount||0);
  const hasBlocking=blockingTotal>0;
  const unmatchedOldCount=report.unmatchedOldRows?.length||0;
  const newQuestionCount=report.newQuestionRows?.length||0;
  const unmatchedRemaining=blockingTotal+unmatchedOldCount+newQuestionCount;
  const showUnmatchedTab=unmatchedRemaining>0||manualMappings.length>0;
  const canManualCompare=(unmatchedOldCount>0&&newQuestionCount>0)||manualMappings.length>0;
  const effectiveTab=activeTab==='unmatched'&&!showUnmatchedTab?'migratable':activeTab;

  const jumpTo=(tab,filter='all')=>{
    setActiveTab(tab);
    if(tab==='migratable')setMigratableFilter(filter);
  };

  const statCells=[
    {label:'完全匹配',value:report.matchedSameAnswer||0,color:'text-emerald-600 dark:text-emerald-400',onClick:()=>jumpTo('migratable','same')},
    {label:'答案修订',value:report.matchedAnswerChanged||0,color:'text-amber-600 dark:text-amber-400',onClick:()=>jumpTo('migratable','answerChanged')},
    {label:'合并重复',value:report.mergedDuplicateQuestions||0,color:'text-emerald-600 dark:text-emerald-400',onClick:()=>jumpTo('migratable','merged')},
    {label:'新增题目',value:report.newQuestions||0,color:'text-indigo-600 dark:text-indigo-400',onClick:()=>jumpTo('unmatched')},
    {label:'旧题未匹配',value:report.removedQuestions||0,color:'text-amber-700 dark:text-amber-300',onClick:()=>jumpTo('unmatched')},
    {label:'异常/歧义',value:blockingTotal,color:'text-red-600 dark:text-red-400',onClick:()=>jumpTo('unmatched')}
  ];

  const migratablePills=[
    {id:'all',label:'全部',count:migratableRows.length},
    {id:'same',label:'完全匹配',count:report.matchedSameAnswer||0},
    ...(report.matchedAnswerChanged>0?[{id:'answerChanged',label:'答案修订',count:report.matchedAnswerChanged}]:[]),
    ...((report.mergedDuplicateRows?.length||0)>0?[{id:'merged',label:'合并重复题',count:report.mergedDuplicateRows.length}]:[]),
    ...(ignoredDeCount>0?[{id:'ignoredDe',label:'忽略「的」',count:ignoredDeCount}]:[]),
    ...((report.manualCount||0)>0?[{id:'manual',label:'人工指定',count:report.manualCount}]:[])
  ];

  const chapterChanges=(report.renamedChapters||0)+(report.newChapters||0);

  return <div style={{viewTransitionName:'modal-backdrop'}} className="qbank-modal-backdrop fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-3 sm:p-5" role="dialog" aria-modal="true" aria-label="题库更新预检" onClick={onCancel}>
    <div style={{viewTransitionName:'modal'}} className={'qbank-modal-panel flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900 '+(canManualCompare?'max-w-4xl':'max-w-3xl')} onClick={e=>e.stopPropagation()}>
      <header className="shrink-0 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">更新前映射预检</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {pendingUpload.target?.name||'私有题库'} · v{pendingUpload.target?.version} → v{pendingUpload.version} · 仅本地 Worker 解密匹配
            </p>
          </div>
          <button type="button" onClick={onCancel} disabled={uploading} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800" aria-label="关闭预检"><X size={18}/></button>
        </div>
      </header>

      <div ref={scrollRootRef} className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-5">
        {hasBlocking
          ?<div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <strong>为防止学习进度串题，本次更新已禁止提交：</strong>
            有 {report.ambiguousCount} 道题存在匹配歧义，另有 {report.unmatchableCount} 道题无法建立有效身份。请先整理 JSON 后重新上传。
          </div>
          :unmatchedOldCount>0||newQuestionCount>0
            ?<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-950/60 dark:text-slate-200">
              <span className="tabular-nums">旧题库 {report.oldQuestionCount} 题 → 新题库 {report.newQuestionCount} 题</span>
              <span className="font-medium tabular-nums text-amber-700 dark:text-amber-300">
                可迁移 {report.migratableCount} 题 · 另有 {unmatchedOldCount} 道旧题未匹配、{newQuestionCount} 道新增题目
              </span>
            </div>
            :<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
              <span className="font-medium tabular-nums">旧题库 {report.oldQuestionCount} 题 → 新题库 {report.newQuestionCount} 题 · 全部 {report.migratableCount} 题已匹配，可直接加密更新</span>
              {(report.manualCount>0||ignoredDeCount>0)&&<span className="tabular-nums text-[0.6875rem] opacity-85">
                {[report.manualCount>0?`人工指定 ${report.manualCount} 题`:'',ignoredDeCount>0?`忽略「的」${ignoredDeCount} 题`:''].filter(Boolean).join(' · ')}
              </span>}
            </div>}

        <div className="grid grid-cols-3 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-6 sm:divide-y-0">
          {statCells.map(cell=>{
            if(!cell.value){
              return <div key={cell.label} className="px-3 py-2">
                <p className="text-[0.6875rem] text-slate-400 dark:text-slate-500">{cell.label}</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-400 dark:text-slate-500">0</p>
              </div>;
            }
            return <button key={cell.label} type="button" onClick={cell.onClick} className="px-3 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">{cell.label}</p>
              <p className={'mt-0.5 text-lg font-bold tabular-nums '+cell.color}>{cell.value}</p>
            </button>;
          })}
        </div>

        <div role="tablist" aria-label="预检分类视图" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
          {showUnmatchedTab&&<button
            type="button"
            role="tab"
            aria-selected={effectiveTab==='unmatched'}
            onClick={()=>setActiveTab('unmatched')}
            className={'flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition '+(effectiveTab==='unmatched'?'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}
          >
            <span className="truncate">未匹配与对照</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[0.625rem] tabular-nums text-slate-600 dark:bg-slate-700 dark:text-slate-200">
              {unmatchedRemaining>0?unmatchedRemaining:`已配 ${manualMappings.length}`}
            </span>
          </button>}
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab==='migratable'}
            onClick={()=>setActiveTab('migratable')}
            className={'flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition '+(effectiveTab==='migratable'?'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}
          >
            <span className="truncate">可迁移题目</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[0.625rem] tabular-nums text-slate-600 dark:bg-slate-700 dark:text-slate-200">{report.migratableCount||0}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveTab==='chapters'}
            onClick={()=>setActiveTab('chapters')}
            className={'flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition '+(effectiveTab==='chapters'?'bg-white text-indigo-700 shadow-sm dark:bg-slate-800 dark:text-indigo-300':'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200')}
          >
            <span className="truncate">章节映射</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[0.625rem] tabular-nums text-slate-600 dark:bg-slate-700 dark:text-slate-200">
              {report.chapterMappings.length}{chapterChanges>0?` · ${chapterChanges} 变动`:''}
            </span>
          </button>
        </div>

        {effectiveTab==='unmatched'&&showUnmatchedTab&&<div role="tabpanel" className="space-y-3.5">
          {report.blockingRows?.length>0&&<section className="space-y-2">
            <h4 className="text-xs font-bold text-red-700 dark:text-red-300">阻止提交 · 匹配歧义 / 无法匹配（{report.blockingRows.length} 题）</h4>
            <PaginatedQuestionList
              items={report.blockingRows}
              isUnmatchedOld={false}
              searchPlaceholder="搜索歧义题号、题干、章节或题型…"
              previewWorker={previewWorker}
              scrollRootRef={scrollRootRef}
            />
          </section>}

          {(unmatchedOldCount>0&&newQuestionCount>0)||manualMappings.length>0
            ?<ManualCompareSection
              unmatchedOldRows={report.unmatchedOldRows||EMPTY_ROWS}
              newQuestionRows={report.newQuestionRows||EMPTY_ROWS}
              manualMappings={manualMappings}
              previewWorker={previewWorker}
              onAddManualMapping={onAddManualMapping}
              onRemoveManualMapping={onRemoveManualMapping}
              onToggleManualAnswerChanged={onToggleManualAnswerChanged}
              onClearManualMappings={onClearManualMappings}
            />
            :unmatchedOldCount>0
              ?<PaginatedQuestionList
                items={report.unmatchedOldRows||EMPTY_ROWS}
                isUnmatchedOld={true}
                searchPlaceholder="搜索旧题编号、章节、题型或旧题 ID…"
                previewWorker={previewWorker}
                scrollRootRef={scrollRootRef}
              />
              :<PaginatedQuestionList
                items={report.newQuestionRows||EMPTY_ROWS}
                isUnmatchedOld={false}
                searchPlaceholder="搜索新增题号、题干、选项、章节或题型…"
                previewWorker={previewWorker}
                scrollRootRef={scrollRootRef}
              />}
        </div>}

        {effectiveTab==='migratable'&&<div role="tabpanel" className="space-y-3">
          {migratablePills.length>1&&<div className="flex flex-wrap gap-1.5">
            {migratablePills.map(pill=><button
              key={pill.id}
              type="button"
              onClick={()=>setMigratableFilter(pill.id)}
              className={'rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold tabular-nums transition '+(migratableFilter===pill.id?'bg-indigo-600 text-white':'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800')}
            >
              {pill.label} {pill.count}
            </button>)}
          </div>}
          {(report.matchedAnswerChanged||0)>0&&<p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            答案修订的题目会保留收藏、已刷记录和历史；旧错题、掌握、背诵及连续答对状态会在用户下次打开新版本时重置。
          </p>}
          <PaginatedQuestionList
            key={migratableFilter}
            items={filteredMigratableRows}
            isUnmatchedOld={false}
            searchPlaceholder="搜索题号、题干、选项、章节或 ID…"
            previewWorker={previewWorker}
            scrollRootRef={scrollRootRef}
          />
        </div>}

        {effectiveTab==='chapters'&&<div role="tabpanel" className="space-y-2.5">
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {report.chapterMappings.map(chapter=><div key={chapter.fromId} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span className="min-w-0 truncate text-slate-700 dark:text-slate-200">
                {chapter.oldName&&chapter.oldName!==chapter.name?`${chapter.oldName} → `:''}{chapter.name}
              </span>
              <span className={'shrink-0 rounded px-1.5 py-0.5 text-[0.6875rem] font-medium tabular-nums '+(chapter.reused?(chapter.renamed?'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300':'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'):'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300')}>
                ID {chapter.id} · {chapter.reused?(chapter.renamed?'改名保留':'保留'):'新建'}
              </span>
            </div>)}
          </div>
          <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">章节同名时优先保留原 ID；改名时依据已匹配题目建立唯一映射；合并或拆分无法确认时使用新 ID。</p>
        </div>}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
        <button type="button" onClick={onCancel} disabled={uploading} className="min-h-10 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300">取消更新</button>
        <button type="button" onClick={onConfirm} disabled={uploading||hasBlocking} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{uploading?<Loader2 size={14} className="animate-spin"/>:<ShieldCheck size={14}/>} {uploading?'正在加密上传…':'确认并加密更新'}</button>
      </footer>
    </div>
  </div>;
}
