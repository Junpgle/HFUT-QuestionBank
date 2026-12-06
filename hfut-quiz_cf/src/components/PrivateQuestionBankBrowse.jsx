import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowUp,Search,SlidersHorizontal} from 'lucide-react';
import {FullscreenButton} from './FullscreenButton';
import {ICON_BUTTON} from './ui/styles.js';
import {BrowseCard} from './QuestionBankBrowse.jsx';
import {BROWSE_SORTS,buildBrowseStats,statsFor} from '../utils/browseSort.js';

const TYPES=[['all','全部题型'],['single','单选题'],['multiple','多选题'],['judgment','判断题'],['fill','填空题'],['big','简答题']];
const field='min-w-0 w-full min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200';

function LazyPrivateBrowseCard({row,provider,root,showAnswers,showOptions,showAnalysis,favorite,onToggleFavorite,sort,stats}){
  const host=useRef(null),loadedRef=useRef(null);
  const [question,setQuestion]=useState(null);
  useEffect(()=>{
    if(!root||!host.current)return;
    let active=true,visible=false,loading=false;
    const load=()=>{
      if(loading||loadedRef.current)return;
      loading=true;
      provider.getQuestion(row.id).then(value=>{
        if(active&&visible&&value){loadedRef.current=value;setQuestion(value);}
      }).catch(()=>{}).finally(()=>{
        loading=false;
        if(active&&visible&&!loadedRef.current)load();
      });
    };
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(entry=>entry.isIntersecting);
      if(visible)load();
      else{loadedRef.current=null;setQuestion(null);}
    },{root,rootMargin:'650px 0px'});
    observer.observe(host.current);
    return ()=>{active=false;observer.disconnect();loadedRef.current=null;};
  },[provider,row.id,root]);
  return <div ref={host} data-browse-number={row.number} data-browse-id={row.id} className="min-h-[260px]" style={{contentVisibility:'auto',containIntrinsicSize:'auto 260px'}}>
    {question
      ?<BrowseCard row={{q:question,number:row.number,chapterId:row.chapterId}} groupLabel={row.groupLabel} showAnswers={showAnswers} showOptions={showOptions} showAnalysis={showAnalysis} favorite={favorite} onToggleFavorite={onToggleFavorite} sort={sort} stats={stats}/>
      :<div aria-busy="true" className="flex min-h-[220px] items-center gap-3 rounded-card border border-dashed border-slate-200 bg-white/70 px-4 py-5 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900/50"><span className="h-8 w-8 shrink-0 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"/><span>第 {row.number} 题 · 滚动到附近时从本地题库读取</span></div>}
  </div>;
}

export function PrivateQuestionBankBrowse({provider,subjectName,chapterOptions=[],favoriteIds,wrongIds,masteredIds,attemptHistory,onToggleFavorite,onBack}){
  const [keyword,setKeyword]=useState(''),[type,setType]=useState('all'),[chapter,setChapter]=useState('all'),[status,setStatus]=useState('all');
  const [order,setOrder]=useState('original'),[sort,setSort]=useState('original');
  const [showAnswers,setShowAnswers]=useState(true),[showOptions,setShowOptions]=useState(true),[showAnalysis,setShowAnalysis]=useState(false);
  const [rows,setRows]=useState([]),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const [current,setCurrent]=useState(1),[jump,setJump]=useState(''),[scrollRoot,setScrollRoot]=useState(null);
  const listRef=useRef(null),frameRef=useRef(0);
  const stats=useMemo(()=>buildBrowseStats(attemptHistory),[attemptHistory]);
  const historyForWorker=useMemo(()=>attemptHistory.map(item=>({id:item.id,questionId:item.questionId,action:item.action,isCorrect:item.isCorrect,objectiveCorrect:item.objectiveCorrect,timestamp:item.timestamp})),[attemptHistory]);
  const favoriteList=useMemo(()=>[...favoriteIds],[favoriteIds]);
  const wrongList=useMemo(()=>[...wrongIds],[wrongIds]);
  const masteredList=useMemo(()=>[...masteredIds],[masteredIds]);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');
    provider.browse({
      options:{keyword,type,chapter,status,order,sort},
      favoriteIds:favoriteList,wrongIds:wrongList,masteredIds:masteredList,attemptHistory:historyForWorker
    }).then(result=>{
      if(!active)return;
      setRows(result.rows||[]);setTotal(Number(result.total)||0);setCurrent(result.rows?.[0]?.number||1);
    }).catch(err=>{
      if(active){setRows([]);setTotal(0);setError(err.message||'读取私密题库速览失败');}
    }).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[provider,keyword,type,chapter,status,order,sort,favoriteList,wrongList,masteredList,historyForWorker]);
  useEffect(()=>()=>cancelAnimationFrame(frameRef.current),[]);
  useEffect(()=>{scrollRoot?.scrollTo({top:0,behavior:'auto'});},[scrollRoot,keyword,type,chapter,status,order,sort]);
  const goTo=number=>{
    const el=listRef.current?.querySelector('[data-browse-number="'+number+'"]');
    if(el){el.scrollIntoView({block:'start',behavior:'smooth'});setCurrent(number);}
  };
  const jumpTo=event=>{
    event.preventDefault();
    const number=Number(jump);
    if(rows.some(row=>row.number===number))goTo(number);
  };
  const handleScroll=()=>{
    cancelAnimationFrame(frameRef.current);
    frameRef.current=requestAnimationFrame(()=>{
      const list=listRef.current,scroller=scrollRoot;
      if(!list||!scroller||!list.children.length)return;
      const top=scroller.getBoundingClientRect().top+4;
      let low=0,high=list.children.length-1;
      while(low<high){const mid=(low+high)>>1;if(list.children[mid].getBoundingClientRect().bottom<=top)low=mid+1;else high=mid;}
      const number=Number(list.children[low]?.dataset?.browseNumber);
      if(number)setCurrent(number);
    });
  };
  const index=rows.findIndex(row=>row.number===current);
  const progress=rows.length?Math.round((Math.max(0,index)+1)*100/rows.length):0;
  const filterCount=Number(Boolean(keyword.trim()))+Number(type!=='all')+Number(chapter!=='all')+Number(status!=='all');
  return <div className="h-[100dvh] min-h-0 w-full overflow-hidden bg-slate-50 dark:bg-slate-950" data-testid="private-bank-browse">
    <header className="flex items-center gap-2 border-b border-slate-200 bg-white/90 px-3 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-5">
      <button type="button" onClick={onBack} aria-label="返回" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-blue-600 [@media(pointer:coarse)]:min-h-11 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-300"><ArrowLeft size={20} aria-hidden="true"/><span>返回</span></button>
      <div className="min-w-0 flex-1"><h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">题库速览</h1><p className="truncate text-xs text-slate-500 dark:text-slate-400">{subjectName} · {total} 道题</p></div>
      <FullscreenButton className={ICON_BUTTON} size={18}/>
      <button type="button" onClick={()=>scrollRoot?.scrollTo({top:0,behavior:'smooth'})} aria-label="回到顶部" className="flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 [@media(pointer:coarse)]:size-11 dark:hover:bg-slate-800"><ArrowUp size={18}/></button>
    </header>
    <div className="flex h-[calc(100%-64px)] min-h-0 flex-col">
      <section className="shrink-0 space-y-2 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[180px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input aria-label="搜索题目" value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="搜索题干、选项、解析或题号" className={field+' pl-9'}/></label>
          <form onSubmit={jumpTo} className="flex shrink-0 gap-1.5"><input aria-label="跳转题号" inputMode="numeric" value={jump} onChange={e=>setJump(e.target.value)} placeholder="题号" className="w-20 min-h-10 rounded-xl border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900"/><button type="submit" disabled={!jump.trim()} className="min-h-10 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40">跳转</button></form>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select aria-label="题型筛选" value={type} onChange={e=>setType(e.target.value)} className={field}>{TYPES.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <select aria-label="章节筛选" value={chapter} onChange={e=>setChapter(e.target.value)} className={field}><option value="all">全部章节</option>{chapterOptions.map(item=><option key={item.id} value={String(item.id)}>{item.name}</option>)}</select>
          <select aria-label="状态筛选" value={status} onChange={e=>setStatus(e.target.value)} className={field}><option value="all">全部状态</option><option value="wrong">错题</option><option value="favorite">收藏</option><option value="unmastered">未掌握</option></select>
          <select aria-label="排序方式" value={sort} onChange={e=>setSort(e.target.value)} className={field}>{BROWSE_SORTS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={order==='similar'} onChange={e=>setOrder(e.target.checked?'similar':'original')}/>相似题聚合</label>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={showAnswers} onChange={e=>setShowAnswers(e.target.checked)}/>显示答案</label>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={showOptions} onChange={e=>setShowOptions(e.target.checked)}/>显示选项</label>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={showAnalysis} onChange={e=>setShowAnalysis(e.target.checked)}/>显示解析</label>
          <span className="ml-auto inline-flex items-center gap-1 text-slate-400"><SlidersHorizontal size={13}/>{filterCount?filterCount+' 项筛选':'全部题目'}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400"><span className="shrink-0 tabular-nums">{loading?'正在检索…':rows.length?('当前第 '+current+' 题 · '+rows.length+' 道匹配'):'无匹配题目'}</span><div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-blue-500 transition-all" style={{width:progress+'%'}}/></div><span className="shrink-0 tabular-nums">{progress}%</span></div>
      </section>
      <div ref={setScrollRoot} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-5">
        {error&&<div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</div>}
        {!loading&&!error&&!rows.length&&<div className="rounded-card border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">没有符合条件的题目</div>}
        <div ref={listRef} className="mx-auto grid w-full max-w-5xl gap-3 sm:gap-4">
          {rows.map(row=><LazyPrivateBrowseCard key={row.id} row={row} provider={provider} root={scrollRoot} showAnswers={showAnswers} showOptions={showOptions} showAnalysis={showAnalysis} favorite={favoriteIds.has(row.id)} onToggleFavorite={onToggleFavorite} sort={sort} stats={statsFor(stats,row.id)}/>)}
        </div>
        {!loading&&rows.length>0&&<div className="mx-auto mt-5 max-w-5xl rounded-xl bg-white p-4 text-center text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">已显示全部 {rows.length} 道匹配题目的位置索引；题目正文仅在滚动到附近时从 Worker 内存按需读取。</div>}
      </div>
    </div>
  </div>;
}
