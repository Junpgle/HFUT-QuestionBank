// 错题、私有题库与「题库速览」共用的题目卡片与排序工具（由原 QuestionBankBrowse 拆出）。
import {memo,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowUp,BookOpen,Bookmark,Check,ChevronRight,Eye,Layers,ListOrdered,Search,SlidersHorizontal,X} from 'lucide-react';
import {FeatureGuide,useFeatureGuide} from './FeatureGuide.jsx';
import {FullscreenButton} from './FullscreenButton';
import {Markdown} from './Markdown';
import {MemoryKeywordText} from './MemoryKeywordText';
import {getQuestionTypeLabel,getQuestionTypeBadgeClass} from '../utils/questionType';
import {answerTexts,groupSimilarQuestions} from '../utils/questionSearch';
import {parseFillAnswer} from '../utils/fillAnswer';
import {BROWSE_SORTS} from '../utils/browseSort';
import {buildBrowseStats,browseComparator,arrangeBrowseRows,statsFor} from '../utils/browseSort';

const types=['single','multiple','judgment','fill','big'];
const buttonClass='inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-blue-400';
// 图标按钮 40px，触屏 44px。
const iconButton='qb-press inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-300';
const fieldClass='min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 lg:text-sm';
const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const readPosition=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const writePosition=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* storage may be unavailable */}};

function RichText({value,keywords}){
  const text=String(value??'');
  return /!\[|\|[^\n]+\|/.test(text)
    ? <Markdown content={text} memoryKeywords={keywords}/>
    : <span className="whitespace-pre-wrap break-words"><MemoryKeywordText text={text} keywords={keywords}/></span>;
}

export const BrowseCard=memo(function BrowseCard({row,groupLabel,showAnswers,showOptions,showAnalysis,favorite,onToggleFavorite,sort,stats}){
  const {q,number}=row;
  const [revealed,setRevealed]=useState(false);
  const visible=showAnswers||revealed;
  const objective=q.type!=='fill'&&q.type!=='big';
  const options=Array.isArray(q.options)?q.options:[];
  const indices=Array.isArray(q.rawAnswer)?q.rawAnswer.filter(i=>Number.isInteger(i)&&i>=0&&i<options.length):[];
  const answers=q.type==='fill'
    ? parseFillAnswer(options[0],q.question).map(a=>a.join(' / ')).filter(Boolean)
    : objective&&indices.length?indices.map(i=>options[i]):answerTexts(q).filter(Boolean);
  const keywords=visible?q.memoryKeywords:undefined;
  return <article id={'browse-question-'+number} data-browse-number={number} data-browse-id={q.id}
    className="min-w-0 rounded-card border border-slate-200/90 bg-white p-4 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-6 xl:p-7"
    style={{contentVisibility:'auto',containIntrinsicSize:'auto 260px'}}>
    {groupLabel&&<div className="mb-4 flex items-center gap-2 border-b border-blue-100 pb-3 text-sm font-bold text-blue-700 dark:border-blue-900/60 dark:text-blue-300"><Layers size={16} className="shrink-0"/>{groupLabel}</div>}
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">第 {number} 题</span>
      <span className={'rounded-md px-2 py-1 font-bold '+getQuestionTypeBadgeClass(q.type)}>{getQuestionTypeLabel(q.type)}题</span>
      <span className="min-w-0 flex-1 break-words text-slate-400 dark:text-slate-500">{q.category}</span>
      {q.masteryEligible===false&&<span className="rounded-md bg-amber-50 px-2 py-1 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">答案有争议</span>}
      <button type="button" onClick={()=>onToggleFavorite(q.id)} aria-pressed={favorite} aria-label={favorite?'取消收藏':'收藏此题'} className={iconButton+' ml-auto '+(favorite?'!text-amber-500':'hover:!text-amber-500')}><Bookmark size={19} fill={favorite?'currentColor':'none'}/></button>
    </div>
    {sort!=='original'&&stats.attempts>0&&<div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-500 dark:text-slate-400"><span>已刷 {stats.attempts} 次</span><span className={stats.wrong?'text-red-600 dark:text-red-400':''}>错 {stats.wrong} 次</span><span>正确率 {Math.round(stats.correct/stats.attempts*100)}%</span>{stats.last!==null&&<span>最近 {new Date(stats.last).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}</span>}{sort==='last-wrong'&&stats.lastWrong!==null&&<span>最近答错 {new Date(stats.lastWrong).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}</span>}</div>}
    {sort!=='original'&&!stats.attempts&&<p className="mb-3 text-xs text-slate-400">暂无作答记录</p>}
    <div className="mb-4 break-words text-base font-bold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-lg xl:text-xl"><RichText value={q.question} keywords={keywords}/></div>
    {objective&&showOptions&&<div className="space-y-2">
      {options.map((opt,i)=>{
        const correct=visible&&indices.includes(i);
        return <div key={i} className={'flex min-w-0 items-start gap-3 rounded-xl border px-3 py-2.5 text-sm leading-relaxed sm:text-base '+(correct?'border-green-200 bg-green-50 font-medium text-green-800 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-300':'border-slate-100 bg-slate-50/60 text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300')}>
          <span className={'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold '+(correct?'border-green-500 bg-green-500 text-white':'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400')}>{String.fromCharCode(65+i)}</span><div className="min-w-0 flex-1"><RichText value={opt} keywords={correct?keywords:undefined}/></div>{correct&&<Check size={16} className="shrink-0"/>}
        </div>;
      })}
    </div>}
    {visible?<div className="mt-4 rounded-xl border border-green-100 bg-green-50/80 px-4 py-3 text-sm leading-relaxed text-green-800 dark:border-green-900/50 dark:bg-green-950/25 dark:text-green-300 sm:text-base">
      <span className="font-bold">答案：</span>{answers.length?answers.map((answer,i)=><div key={i} className="inline"><RichText value={(objective&&indices[i]!=null?String.fromCharCode(65+indices[i])+'. ':'')+answer} keywords={keywords}/>{i<answers.length-1?'；':''}</div>):'暂无答案'}
      {!showAnswers&&<button type="button" className="ml-2 rounded-md px-1.5 py-0.5 font-semibold underline" onClick={()=>setRevealed(false)}>隐藏</button>}
    </div>:<button type="button" className={buttonClass+' mt-3'} onClick={()=>setRevealed(true)}>揭晓答案</button>}
    {visible&&(showAnalysis||q.masteryEligible===false)&&<div className="mt-4 min-w-0 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-sm dark:border-blue-900/50 dark:bg-blue-950/20">
      <div className="mb-2 flex items-center gap-2 font-bold text-blue-700 dark:text-blue-300"><BookOpen size={16}/>答案解析</div>
      <Markdown content={q.explanation||'暂无解析'} memoryKeywords={keywords}/>
      {q.explanationCorrection?.contributor&&<p className="mt-2 text-xs text-slate-500">感谢 {q.explanationCorrection.contributor} 帮助勘误</p>}
    </div>}
  </article>;
});

export function QuestionBankBrowse({bank,subject,subjectName,user,favoriteIds,wrongIds,masteredIds,attemptHistory,onToggleFavorite,onBack}){
  const storageKey='qbank-browse-position:'+encodeURIComponent(String(user?.id??'guest'))+':'+encodeURIComponent(subject);
  const similarGuide=useFeatureGuide('browse-similar',user?.id,{autoShow:true});
  const [saved]=useState(()=>readPosition(storageKey));
  const [keyword,setKeyword]=useState('');
  const [order,setOrder]=useState('original');
  const [sort,setSort]=useState('original');
  const stats=useMemo(()=>buildBrowseStats(attemptHistory),[attemptHistory]);
  const [type,setType]=useState('all');
  const [chapter,setChapter]=useState('all');
  const [status,setStatus]=useState('all');
  const [showAnswers,setShowAnswers]=useState(true);
  const [showOptions,setShowOptions]=useState(true);
  const [showAnalysis,setShowAnalysis]=useState(false);
  const [current,setCurrent]=useState(1);
  const [jump,setJump]=useState('');
  const [drawer,setDrawer]=useState(null);
  const directoryRef=useRef(null);
  const [savedPosition,setSavedPosition]=useState(saved);
  const listRef=useRef(null),scrollRef=useRef(null),frameRef=useRef(0),positionRef=useRef(saved);
  const rows=useMemo(()=>Object.entries(bank||{}).flatMap(([chapterId,questions])=>questions.map(q=>({q,chapterId}))).map((row,i)=>({...row,number:i+1})),[bank]);
  const chapters=useMemo(()=>[...new Map(rows.map(({q,chapterId})=>[chapterId,q.category||'章节 '+chapterId]))],[rows]);
  const unfiltered=order==='original'&&sort==='original'&&!keyword.trim()&&type==='all'&&chapter==='all'&&status==='all';
  const groups=useMemo(()=>order==='similar'?groupSimilarQuestions(rows.map(row=>row.q)):[],[rows,order]);
  const filtered=useMemo(()=>{
    const term=normalize(keyword);
    return rows.filter(({q,chapterId,number})=>(type==='all'||q.type===type)&&(chapter==='all'||chapterId===chapter)&&
      (status==='all'||status==='favorite'&&favoriteIds.has(q.id)||status==='wrong'&&wrongIds.has(q.id)||status==='unmastered'&&!masteredIds.has(q.id))&&
      (!term||String(number)===term||normalize([q.question,...(q.options||[]),q.explanation].join('\n')).includes(term)));
  },[rows,keyword,type,chapter,status,favoriteIds,wrongIds,masteredIds]);
  const compare=useMemo(()=>browseComparator(sort,stats,{masteredIds,favoriteIds}),[sort,stats,masteredIds,favoriteIds]);
  const display=useMemo(()=>arrangeBrowseRows({filtered,rows,groups,grouped:order==='similar',sort,compare}),[filtered,rows,groups,order,sort,compare]);
  const goTo=number=>{
    const el=listRef.current?.querySelector('[data-browse-number="'+number+'"]');
    if(el){el.scrollIntoView({block:'start',behavior:'instant'});setCurrent(number);if(unfiltered&&el.dataset.browseId){const value={id:el.dataset.browseId,number};positionRef.current=value;writePosition(storageKey,value);setSavedPosition(value);}}
  };
  useLayoutEffect(()=>{
    cancelAnimationFrame(frameRef.current);
    if(scrollRef.current)scrollRef.current.scrollTop=0;
    // A reset at scrollTop=0 does not emit a scroll event. Resolve the first
    // displayed number directly rather than retaining a stale original number.
    const first=listRef.current?.firstElementChild;
    if(first)setCurrent(Number(first.dataset.browseNumber));
  },[keyword,type,chapter,status,order,sort]);
  useEffect(()=>()=>cancelAnimationFrame(frameRef.current),[]);
  const handleScroll=()=>{
    cancelAnimationFrame(frameRef.current);
    frameRef.current=requestAnimationFrame(()=>{
      const list=listRef.current,scroller=scrollRef.current;
      if(!list||!scroller||!list.children.length)return;
      const top=scroller.getBoundingClientRect().top+2;
      let low=0,high=list.children.length-1;
      while(low<high){const mid=(low+high)>>1;if(list.children[mid].getBoundingClientRect().bottom<=top)low=mid+1;else high=mid;}
      const el=list.children[low],number=Number(el.dataset.browseNumber);
      setCurrent(number);
      if(unfiltered&&el.dataset.browseId&&positionRef.current?.id!==el.dataset.browseId){
        const value={id:el.dataset.browseId,number};
        positionRef.current=value;writePosition(storageKey,value);setSavedPosition(value);
      }
    });
  };
  const savedRow=savedPosition&&rows.find(row=>row.q.id===savedPosition.id);
  const initialRow=saved&&rows.find(row=>row.q.id===saved.id);
  const jumpTo=e=>{e.preventDefault();const n=Number(jump);if(filtered.some(row=>row.number===n))goTo(n);};
  const visibleNumber=display.some(({row})=>row.number===current)?current:display[0]?.row.number;
  const activeIndex=display.findIndex(({row})=>row.number===visibleNumber);
  const progress=display.length?Math.round((activeIndex+1)*100/display.length):0;
  const filterCount=Number(Boolean(keyword.trim()))+Number(type!=='all')+Number(chapter!=='all')+Number(status!=='all');
  useEffect(()=>{
    const nav=directoryRef.current;
    const item=nav?.querySelector('[aria-current="true"]');
    if(!nav||!item||!nav.clientHeight)return;
    const rect=item.getBoundingClientRect(),outer=nav.getBoundingClientRect();
    if(rect.top<outer.top+16||rect.bottom>outer.bottom-16)
      nav.scrollTop+=rect.top-outer.top-(nav.clientHeight-rect.height)/2;
  },[visibleNumber,drawer,order,sort,filterCount]);
  useEffect(()=>{
    if(!drawer)return;
    const close=e=>{if(e.key==='Escape'){e.preventDefault();setDrawer(null);}};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[drawer]);
  const resetFilters=()=>{setKeyword('');setType('all');setChapter('all');setStatus('all');};
  const backToTop=()=>{scrollRef.current?.scrollTo({top:0,behavior:'instant'});if(display[0])setCurrent(display[0].row.number);};
  const orderSwitch=<div className="relative">
    <div role="group" aria-label="题目排列方式" className="flex min-w-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {[[ 'original','逐题浏览',ListOrdered ],[ 'similar','相似题聚合',Layers ]].map(([value,label,Icon])=><button key={value} type="button" aria-pressed={order===value} onClick={()=>{setOrder(value);if(value==='similar')similarGuide.dismiss();}} className={'flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold transition-colors sm:px-3 sm:text-sm '+(order===value?'bg-white text-blue-600 shadow-sm dark:bg-slate-900 dark:text-blue-300':'text-slate-500 dark:text-slate-400')}><Icon size={15} className="shrink-0"/>{label}</button>)}
    </div>
    <FeatureGuide
      visible={similarGuide.visible}
      placement="bottom-start"
      title="相似题可以放在一起看"
      description="开启「相似题聚合」，把相近考点集中浏览，便于对比归纳；未归组的题目也不会遗漏。"
      actionLabel="试试聚合"
      onAction={()=>{setOrder('similar');similarGuide.dismiss();}}
      onDismiss={similarGuide.dismiss}
      testId="guide-browse-similar"
    />
  </div>;
  const sortLabel=BROWSE_SORTS.find(([value])=>value===sort)?.[1]||'原始题号';
  const toggleRows=[[showAnswers,setShowAnswers,'显示答案'],[showOptions,setShowOptions,'显示选项'],[showAnalysis,setShowAnalysis,'显示解析']];
  return <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-slate-100 dark:bg-slate-950" data-testid="bank-browse">
    <header className="z-10 shrink-0 border-b border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5 lg:px-6 lg:py-3 [@media(max-height:500px)]:py-1">
        <button type="button" aria-label="返回科目主页" onClick={onBack} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-xl px-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-blue-600 [@media(pointer:coarse)]:min-h-11 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-300"><ArrowLeft size={20} aria-hidden="true"/><span>返回</span></button>
        <div className="min-w-0 flex-1 lg:flex lg:items-center lg:gap-3">
          <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100 lg:text-lg">题库速览</h1>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400 lg:border-l lg:border-slate-200 lg:pl-3 lg:dark:border-slate-700 lg:text-sm">{subjectName}</p>
        </div>
        <div className="hidden w-72 shrink-0 lg:block xl:w-80">{orderSwitch}</div>
        <button type="button" aria-label="题目目录" aria-controls="browse-directory" aria-expanded={drawer==='directory'} onClick={()=>setDrawer(v=>v==='directory'?null:'directory')} className={iconButton+' lg:hidden'}><ListOrdered size={20}/></button>
        <button type="button" aria-label="筛选与阅读设置" aria-controls="browse-settings" aria-expanded={drawer==='settings'} onClick={()=>setDrawer(v=>v==='settings'?null:'settings')} className={iconButton+' relative xl:hidden'}><SlidersHorizontal size={19}/>{filterCount>0&&<span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-blue-500"/>}</button>
        <FullscreenButton className={iconButton} size={20}/>
      </div>
      <div className="flex items-center gap-2 px-3 pb-2 sm:px-5 lg:hidden"><div className="min-w-0 flex-1">{orderSwitch}</div><span className="shrink-0 text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400" aria-label="当前浏览位置">{activeIndex+1}/{display.length}</span></div>
      <div className="h-1 overflow-hidden bg-slate-100 dark:bg-slate-800" aria-hidden="true"><div className="h-full rounded-r-full bg-blue-500 transition-[width] duration-200 motion-reduce:transition-none" style={{width:progress+'%'}}/></div>
    </header>

    <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
      {drawer&&<button type="button" aria-label="关闭面板" onClick={()=>setDrawer(null)} className={'absolute inset-0 z-20 bg-slate-950/40 backdrop-blur-[2px] '+(drawer==='directory'?'lg:hidden':'xl:hidden')}/>}
      <aside id="browse-directory" className={'min-h-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:static lg:z-auto lg:flex lg:w-64 lg:shrink-0 2xl:w-72 '+(drawer==='directory'?'absolute inset-y-0 left-0 z-30 flex w-[min(86vw,20rem)] shadow-xl lg:shadow-none':'hidden')}>
        <div className="shrink-0 border-b border-slate-100 p-4 dark:border-slate-800 [@media(max-height:500px)]:p-2">
          <div className="mb-3 [@media(max-height:500px)]:mb-1 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100"><ListOrdered size={18} className="text-blue-500"/>题目目录</h2><button type="button" onClick={()=>setDrawer(null)} aria-label="关闭目录" className={iconButton+' lg:hidden'}><X size={19}/></button></div>
          <div className="flex items-end justify-between gap-2 [@media(max-height:500px)]:hidden"><span className="text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">{activeIndex+1}<span className="ml-1 text-sm font-medium text-slate-400">/ {display.length}</span></span><span className="text-xs text-slate-500">浏览位置</span></div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 [@media(max-height:500px)]:hidden"><div className="h-full rounded-full bg-blue-500 transition-[width] motion-reduce:transition-none" style={{width:progress+'%'}}/></div>
          <form onSubmit={e=>{jumpTo(e);if(filtered.some(row=>row.number===Number(jump)))setDrawer(null);}} className="mt-4 flex items-center gap-2 [@media(max-height:500px)]:mt-1">
            <input aria-label="跳转题号" type="number" min="1" max={rows.length||1} value={jump} onChange={e=>setJump(e.target.value)} placeholder="原题号" className={fieldClass+' w-0 flex-1'}/>
            <button type="submit" disabled={!filtered.some(r=>r.number===Number(jump))} className={buttonClass+' shrink-0 disabled:opacity-40'}>跳转</button>
          </form>
          {unfiltered&&savedRow&&savedRow.number>1&&<button type="button" onClick={()=>{goTo(savedRow.number);setDrawer(null);}} className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-blue-50 px-3 py-2.5 text-sm font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 [@media(max-height:500px)]:hidden">继续第 {savedRow.number} 题<ChevronRight size={16}/></button>}
        </div>
        <nav ref={directoryRef} aria-label="题号导航" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <div className="grid grid-cols-5 gap-2">
            {display.map(({row,groupLabel})=><div key={row.q.id} className="contents">
              {groupLabel&&<div className="col-span-full mt-2 flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400"><Layers size={13}/>{groupLabel}</div>}
              <button type="button" aria-label={'第 '+row.number+' 题'} aria-current={row.number===visibleNumber?'true':undefined} onClick={()=>{goTo(row.number);setDrawer(null);}} className={'flex aspect-square min-h-9 items-center justify-center rounded-lg text-xs font-bold tabular-nums transition-colors sm:text-sm '+(row.number===visibleNumber?'bg-blue-600 text-white shadow-sm':'bg-slate-50 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800')}>{row.number}</button>
            </div>)}
          </div>
          {!display.length&&<p className="py-8 text-center text-sm text-slate-400">暂无匹配题目</p>}
        </nav>
        <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800 [@media(max-height:500px)]:p-1.5"><button type="button" onClick={()=>{backToTop();setDrawer(null);}} className={buttonClass+' w-full'}><ArrowUp size={16}/>回到顶部</button></div>
      </aside>

      <main ref={scrollRef} onScroll={handleScroll} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-8 pt-3 sm:px-5 sm:pt-5 lg:px-6 lg:pt-6 2xl:px-10" data-testid="bank-browse-scroll">
        <div className="mx-auto w-full max-w-4xl">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2 px-1 sm:mb-4">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300"><span className="hidden text-blue-500 sm:inline-flex"><Eye size={18}/></span><span className="truncate">{order==='similar'?'相似题聚合':'连续阅读'}</span><span className="shrink-0 text-xs font-medium text-slate-400">· {display.length} 题</span></div>
            <button type="button" aria-label="更改排序" onClick={()=>setDrawer('settings')} className="min-h-9 min-w-0 truncate rounded-xl bg-blue-50 px-3 text-xs font-semibold text-blue-600 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 xl:hidden">{sortLabel}{filterCount>0?' · 筛选 '+filterCount:''}</button>
            <span className="hidden text-xs font-medium text-blue-600 dark:text-blue-400 xl:block">{sortLabel}</span>
            <span className="hidden shrink-0 text-xs text-slate-400 lg:block">浏览不计入掌握度</span>
          </div>
          {unfiltered&&initialRow&&initialRow.number>1&&<button type="button" onClick={()=>goTo(initialRow.number)} className="mb-3 flex w-full items-center justify-between rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3 text-sm font-semibold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300 lg:hidden">继续第 {initialRow.number} 题<ChevronRight size={16}/></button>}
          <div ref={listRef} className="space-y-3 sm:space-y-4" data-testid="bank-browse-list">
            {display.map(({row,groupLabel})=><BrowseCard key={row.q.id} row={row} groupLabel={groupLabel} showAnswers={showAnswers} showOptions={showOptions} showAnalysis={showAnalysis} favorite={favoriteIds.has(row.q.id)} onToggleFavorite={onToggleFavorite} sort={sort} stats={statsFor(stats,row.q.id)}/>)}
          </div>
          <p className="py-8 text-center text-sm text-slate-400">{display.length?'已到达题库末尾':'暂无符合条件的题目'}</p>
        </div>
      </main>

      <aside id="browse-settings" className={'min-h-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 xl:static xl:z-auto xl:flex xl:w-64 xl:shrink-0 2xl:w-72 '+(drawer==='settings'?'absolute inset-y-0 right-0 z-30 flex w-[min(90vw,22rem)] shadow-xl xl:shadow-none':'hidden')}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800"><h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100"><SlidersHorizontal size={18} className="text-blue-500"/>阅读设置</h2><button type="button" aria-label="关闭阅读设置" onClick={()=>setDrawer(null)} className={iconButton+' xl:hidden'}><X size={19}/></button></div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">排序方式</h3>
            <select aria-label="题目排序方式" className={fieldClass+' w-full'} value={sort} onChange={e=>setSort(e.target.value)}>{BROWSE_SORTS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
            {order==='similar'&&sort!=='original'&&<p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">按组内最优先题目排列相似组，组内也按此排序；其他题目集中在后面。</p>}
          </section>
          <section className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">题目筛选</h3>{filterCount>0&&<button type="button" onClick={resetFilters} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800">重置</button>}</div>
            <label className="relative block"><Search size={16} className="absolute left-3 top-3.5 text-slate-400"/><input aria-label="搜索题目" value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="搜索题干、题号" className={fieldClass+' w-full pl-9'}/></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">题型<select aria-label="筛选题型" className={fieldClass+' mt-1 w-full'} value={type} onChange={e=>setType(e.target.value)}><option value="all">全部题型</option>{types.map(t=><option key={t} value={t}>{getQuestionTypeLabel(t)}题</option>)}</select></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">章节<select aria-label="筛选章节" className={fieldClass+' mt-1 w-full'} value={chapter} onChange={e=>setChapter(e.target.value)}><option value="all">全部章节</option>{chapters.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">学习状态<select aria-label="筛选学习状态" className={fieldClass+' mt-1 w-full'} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">全部状态</option><option value="favorite">收藏</option><option value="wrong">错题</option><option value="unmastered">未掌握</option></select></label>
          </section>
          <section className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">显示内容</h3>
            {toggleRows.map(([checked,set,label])=><label key={label} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700 dark:bg-slate-800/60 dark:text-slate-200"><span>{label}</span><input type="checkbox" role="switch" checked={checked} onChange={e=>set(e.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:bg-slate-600"/></label>)}
          </section>
        </div>
        <div className="shrink-0 border-t border-slate-100 p-4 dark:border-slate-800">
          <button type="button" onClick={()=>setDrawer(null)} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 xl:hidden">查看 {display.length} 道题</button>
          <p className="hidden text-xs leading-relaxed text-slate-400 xl:block">仅调整阅读方式，不改变题目答案及学习记录。</p>
        </div>
      </aside>
    </div>
  </div>;
}
