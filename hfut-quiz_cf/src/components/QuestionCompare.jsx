import {useEffect,useMemo,useState} from 'react';
import {PrivateBankUnlockGate} from './PrivateBankUnlockGate.jsx';
import {useModalExit} from '../utils/studyMotion';
import {ArrowLeft,Search,X} from 'lucide-react';
import {DashboardSearchPanel} from './DashboardSearchPanel';
import {MemoryKeywordText} from './MemoryKeywordText';
import {Markdown} from './Markdown';
import {getQuestionTypeLabel} from '../utils/questionType';
import {parseFillAnswer} from '../utils/fillAnswer';
import {answerTexts,defaultSearchFilters,recommendRelatedQuestions,searchQuestionBank} from '../utils/questionSearch';

const buttonClass='shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold border transition-all bg-slate-50 border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50/60 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-400 dark:hover:text-blue-300 dark:hover:border-blue-800/60';
const empty=new Set();
function Preview({question,label}){
  const answers=answerTexts(question);
  const fill=question.type==='fill';
  const big=question.type==='big';
  return <article className="min-w-0 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
    <p className="text-xs font-bold text-blue-600 dark:text-blue-400">{label} · {getQuestionTypeLabel(question.type)} · {question.category}</p>
    <h3 className="font-bold leading-relaxed break-words"><MemoryKeywordText text={question.question} keywords={question.memoryKeywords}/></h3>
    {!fill&&!big&&<div className="space-y-2">{(question.options||[]).map((option,i)=>{
      const correct=Array.isArray(question.rawAnswer)?question.rawAnswer.map(Number).includes(i):answers.includes(String(option));
      return <div key={i} className={'rounded-lg border p-2.5 text-sm flex gap-2 '+(correct?'border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300':'border-slate-100 dark:border-slate-800')}>
        <span className="shrink-0">{String.fromCharCode(65+i)}.</span><span className="min-w-0 flex-1 break-words"><MemoryKeywordText text={option} keywords={correct?question.memoryKeywords:undefined}/></span>{correct&&<span className="shrink-0 text-xs font-semibold">正确</span>}
      </div>;
    })}</div>}
    {(fill||big)&&<div className="rounded-lg bg-green-50 dark:bg-green-950/30 p-3 text-sm text-green-800 dark:text-green-300 whitespace-pre-wrap break-words"><strong>参考答案</strong><div className="mt-1"><MemoryKeywordText text={fill?parseFillAnswer(question.options?.[0],question.question).map(a=>a.join(' / ')).join('；'):answers.join('\n')} keywords={question.memoryKeywords}/></div></div>}
    {question.explanation&&<div className="border-t border-slate-100 dark:border-slate-800 pt-3 text-sm leading-relaxed"><div className="mb-1 text-xs font-bold text-slate-500">解析</div><Markdown content={question.explanation} memoryKeywords={question.memoryKeywords}/></div>}
  </article>;
}
function CompareDialog({current,bank,privateBankProvider,chapterOptions,brushedIds,favoriteIds,selectedIndices,attemptHistory,onClose,onTrialUnlock}){
  const {panelRef:ref,close}=useModalExit();
  const all=useMemo(()=>Object.values(bank||{}).flat().filter(q=>q?.id),[bank]);
  const candidates=useMemo(()=>all.filter(q=>q.id!==current.id),[all,current.id]);
  const localSuggestions=useMemo(()=>recommendRelatedQuestions(current,candidates,5,{selectedIndices,brushedIds,attemptHistory}),[current,candidates,selectedIndices,brushedIds,attemptHistory]);
  const [remoteSuggestions,setRemoteSuggestions]=useState([]);
  const selectedIndicesKey=selectedIndices.join(',');
  const brushedIdsKey=[...brushedIds].join(',');
  const attemptHistoryKey=attemptHistory.map(item=>[item.id,item.questionId,item.timestamp,item.isCorrect].join(':')).join('|');
  useEffect(()=>{
    setRemoteSuggestions([]);
    if(!privateBankProvider)return;
    let active=true;
    privateBankProvider.related({questionId:current.id,selectedIndices,brushedIds:[...brushedIds],attemptHistory:attemptHistory.map(item=>({questionId:item.questionId,action:item.action,isCorrect:item.isCorrect,objectiveCorrect:item.objectiveCorrect,timestamp:item.timestamp}))})
      .then(rows=>{if(active)setRemoteSuggestions(rows);}).catch(()=>{if(active)setRemoteSuggestions([]);});
    return ()=>{active=false;};
  },[privateBankProvider,current.id,selectedIndicesKey,brushedIdsKey,attemptHistoryKey]);
  const suggestions=privateBankProvider?remoteSuggestions:localSuggestions;
  const chapters=chapterOptions?.length?chapterOptions:[...new Map(all.filter(q=>q.lectureId!=null).map(q=>[q.lectureId,{id:q.lectureId,name:q.category||String(q.lectureId)}])).values()];
  const [keyword,setKeyword]=useState(''),[filters,setFilters]=useState(defaultSearchFilters),[results,setResults]=useState([]),[searched,setSearched]=useState(false),[detail,setDetail]=useState(null);
  useEffect(()=>{const d=ref.current;if(!d.open)d.showModal();return()=>{if(d.open)d.close();};},[]);
  async function search(){
    setSearched(true);setResults([]);
    try{
      const next=privateBankProvider
        ?await privateBankProvider.search({keyword,filters,brushedIds:[...brushedIds],favoriteIds:[...favoriteIds]})
        :searchQuestionBank(all,keyword,filters,brushedIds,favoriteIds);
      setResults(next);
    }catch{setResults([]);}
  }
  return <dialog ref={ref} aria-label="题库搜索与易混题对比" className="qbank-modal-panel qbank-native-dialog m-auto w-[calc(100%-1.5rem)] max-w-5xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-slate-100 backdrop:bg-black/55" onCancel={e=>{e.preventDefault();close(onClose);}}>
    <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 font-bold min-w-0">{detail?<button type="button" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="返回搜索结果" onClick={()=>setDetail(null)}><ArrowLeft size={18}/></button>:<Search size={19} className="text-blue-600"/>}<span>{detail?(detail.id===current.id?'题目详情':'题目对比'):'题库搜索与易混题'}</span></div>
      <button type="button" aria-label="关闭题库搜索" onClick={()=>close(onClose)} className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20}/></button>
    </div>
    <div className="p-4 md:p-6">
      {detail?<div key={detail.id} className={detail.id===current.id?'animate-enter grid gap-4':'animate-enter grid md:grid-cols-2 gap-4'}><Preview question={current} label="当前题目"/>{detail.id!==current.id&&<Preview question={detail} label="对比题目"/>}</div>:<>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">仅查看，不改变当前作答或学习进度。</p>
        <section className="mb-5 space-y-2" aria-label="可能混淆的题目">
          <div className="flex items-baseline justify-between gap-2"><h3 className="font-bold text-sm">可能混淆的题目</h3><span className="text-xs text-slate-400">{suggestions.some(x=>x.matched)?'优先匹配本次错选':suggestions.some(x=>x.historicalCount)?'根据历史错选推荐':'本地相似度推荐'}</span></div>
          {suggestions.length?suggestions.map(({question:q,reason,matched,historicalCount})=><button key={q.id} type="button" onClick={()=>setDetail(q)} className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-left hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20"><div className="text-sm font-semibold line-clamp-2">{q.question}</div><div className={'mt-1 text-xs '+(matched||historicalCount?'font-semibold text-amber-700 dark:text-amber-400':'text-slate-500 dark:text-slate-400')}>{reason} · {q.category}</div></button>):<p className="text-xs text-slate-500">暂无足够相似的题目，可使用下方搜索。</p>}
          {onTrialUnlock&&<PrivateBankUnlockGate label="解锁全部题库，发现更多相似题目" onUnlock={()=>{close(onClose);onTrialUnlock({mode:'related',questionId:current.id});}}/>}
        </section>
        <DashboardSearchPanel embedded open searchKeyword={keyword} setSearchKeyword={setKeyword} searchFilters={filters} setSearchFilters={setFilters} chapterOptions={chapters} performSearch={search} searchResults={results} showSearchResults={searched} setSearchResults={setResults} setShowSearchResults={setSearched} openSearchQuestion={i=>setDetail(results[i])} favoriteIds={favoriteIds}/>
        {onTrialUnlock&&<PrivateBankUnlockGate label="解锁全部题库，获取更多搜索结果" onUnlock={()=>{close(onClose);onTrialUnlock({mode:'search',keyword,filters,questionId:current.id});}}/>}
      </>}
    </div>
  </dialog>;
}

export function QuestionCompare({current,bank,privateBankProvider,chapterOptions,brushedIds=empty,favoriteIds=empty,selectedIndices=[],attemptHistory=[],disabled=false,onTrialUnlock}){
  const [open,setOpen]=useState(false);
  useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  return <>
    <button type="button" data-question-compare aria-label="题库搜索 / 易混题" title={disabled?'作答后可搜索题库 / 对比易混题':'题库搜索 / 易混题'} disabled={disabled} className={buttonClass+' min-h-9 disabled:opacity-40 disabled:cursor-not-allowed'} onClick={()=>{if(!disabled)setOpen(true);}}><Search size={15} aria-hidden="true"/><span className="hidden sm:inline">搜题</span></button>
    {open&&!disabled&&<CompareDialog onTrialUnlock={onTrialUnlock} current={current} bank={bank} privateBankProvider={privateBankProvider} chapterOptions={chapterOptions} brushedIds={brushedIds} favoriteIds={favoriteIds} selectedIndices={selectedIndices} attemptHistory={attemptHistory} onClose={()=>setOpen(false)}/>}
  </>;
}
