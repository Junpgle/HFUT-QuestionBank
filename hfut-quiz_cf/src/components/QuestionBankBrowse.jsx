import {memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowUp,BookOpen,Bookmark,Check,ChevronDown,ChevronRight,Eye,Layers,ListOrdered,Play,Search,SlidersHorizontal,X,Zap} from 'lucide-react';
import {FullscreenButton} from './FullscreenButton';
import {PageNav} from './layout/AppLayout.jsx';
import {useHasPageChrome} from './layout/pageChromeContext.js';
import {ICON_BUTTON} from './ui/styles.js';
import {FeatureGuide,useFeatureGuide} from './FeatureGuide.jsx';
import {Markdown} from './Markdown';
import {MemoryKeywordText} from './MemoryKeywordText';
import {getQuestionTypeLabel,getQuestionTypeBadgeClass} from '../utils/questionType';
import {hasQuestionState} from '../utils/questionId';
import {answerTexts,groupSimilarQuestions,matchesSearchKeyword} from '../utils/questionSearch';
import {BUILTIN_TOPIC_PRESETS,SEARCH_SCOPE_OPTIONS,loadCustomTopicPresets} from '../utils/topicPresets.js';
import {parseFillAnswer} from '../utils/fillAnswer';
import {BROWSE_SORTS,buildBrowseStats,browseComparator,arrangeBrowseRows,statsFor} from '../utils/browseSort';
import {useSharedModalTransition} from '../utils/studyMotion';

const types=['single','multiple','judgment','fill','big'];
const buttonClass='inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-400';
const iconButton='inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-300';
const fieldClass='min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-base text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 lg:text-sm';
const readPosition=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const writePosition=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* storage may be unavailable */}};
const BROWSE_ESTIMATED_ITEM_HEIGHT=332;
const BROWSE_OVERSCAN=4;
const BROWSE_NOISE_CHARS='▒▓░█╳※⌁⟡¤§∆Ж';
function makeBrowseClipboardNoise(length){
  const count=Math.max(64,Math.min(1600,Number(length)||64));
  return Array.from({length:count},()=>BROWSE_NOISE_CHARS[Math.floor(Math.random()*BROWSE_NOISE_CHARS.length)]).join('');
}
function findBrowseOffsetIndex(offsets,value){
  const count=Math.max(0,offsets.length-1);
  if(!count)return 0;
  let low=0,high=count;
  while(low<high){
    const middle=(low+high)>>1;
    if(offsets[middle+1]<=value)low=middle+1;
    else high=middle;
  }
  return Math.min(low,count-1);
}
function BrowseVirtualItem({row,onMeasure,children}){
  const host=useRef(null);
  useLayoutEffect(()=>{
    const node=host.current;
    if(!node)return;
    const measure=()=>{
      const margin=typeof getComputedStyle==='function'?Number.parseFloat(getComputedStyle(node).marginBottom)||0:0;
      onMeasure(row.q.id,node.getBoundingClientRect().height+margin);
    };
    measure();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
    observer?.observe(node);
    window.addEventListener('resize',measure);
    return ()=>{
      observer?.disconnect();
      window.removeEventListener('resize',measure);
    };
  },[row.q.id,onMeasure]);
  return <div ref={host} data-browse-number={row.number} data-browse-id={row.q.id} className="mb-3 sm:mb-4">{children}</div>;
}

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
    className="min-w-0 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 xl:rounded-[2rem] xl:p-7"
    style={{contentVisibility:'auto',containIntrinsicSize:'auto 260px'}}>
    {groupLabel&&<div className="mb-4 flex items-center gap-2 border-b border-indigo-100 pb-3 text-sm font-bold text-indigo-700 dark:border-indigo-900/60 dark:text-indigo-300"><Layers size={16} className="shrink-0"/>{groupLabel}</div>}
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-200">第 {number} 题</span>
      <span className={'rounded-md px-2 py-1 font-bold '+getQuestionTypeBadgeClass(q.type)}>{getQuestionTypeLabel(q.type)}题</span>
      {q.isNew===true&&<span data-new-question-badge className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 font-bold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300">新增</span>}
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
      {!showAnswers&&<button type="button" className="ml-3 underline" onClick={()=>setRevealed(false)}>隐藏</button>}
    </div>:<button type="button" className={buttonClass+' mt-3'} onClick={()=>setRevealed(true)}>揭晓答案</button>}
    {visible&&(showAnalysis||q.masteryEligible===false)&&<div className="mt-4 min-w-0 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="mb-2 flex items-center gap-2 font-bold text-indigo-700 dark:text-indigo-300"><BookOpen size={16}/>答案解析</div>
      <Markdown content={q.explanation||'暂无解析'} memoryKeywords={keywords}/>
      {q.explanationCorrection?.contributor&&<p className="mt-2 text-xs text-slate-500">感谢 {q.explanationCorrection.contributor} 帮助勘误</p>}
    </div>}
  </article>;
});

// Only virtual rows near the viewport hold plaintext. The full private bank remains in its Worker.
function LazyPrivateBrowseCard({row,provider,scrollRef,...cardProps}){
  const host=useRef(null);
  const [question,setQuestion]=useState(null);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const root=scrollRef.current;
    if(!root||!host.current)return;
    let active=true,visible=false,loading=false,loaded=false;
    setQuestion(null);setError('');
    const load=async()=>{
      if(!active||!visible||loading||loaded)return;
      loading=true;
      try{
        const value=await provider.getQuestion(row.q.id);
        if(!value)throw new Error('题目不存在，请重新打开题库');
        if(active&&visible){loaded=true;setQuestion(value);}
      }catch(err){
        if(active&&visible)setError(err?.message||'题目读取失败');
      }finally{loading=false;}
    };
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(entry=>entry.isIntersecting);
      if(visible){setError('');load();}
      else{loaded=false;setQuestion(null);setError('');}
    },{root,rootMargin:'320px 0px'});
    observer.observe(host.current);
    return ()=>{active=false;observer.disconnect();};
  },[provider,row.q.id,scrollRef,retry]);
  return <div ref={host} data-browse-number={row.number} data-browse-id={row.q.id} className="min-h-[260px]">
    {question?<BrowseCard {...cardProps} row={{...row,q:question}}/>:
      <div aria-busy={!error} className="flex min-h-[260px] flex-wrap items-center gap-3 rounded-[1.5rem] border border-dashed border-slate-200 bg-white/70 px-4 py-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
        <span>第 {row.number} 题 · {error||'滚动到附近时读取题目'}</span>
        {error&&<button type="button" className={buttonClass} onClick={()=>setRetry(v=>v+1)}>重试</button>}
      </div>}
  </div>;
}

export function QuestionBankBrowse({bank,provider,chapterOptions=[],subject,subjectId=null,subjectName,subjectShortName,user,favoriteIds,wrongIds,masteredIds,attemptHistory,onToggleFavorite,onStartTopicQuiz=null,onStartTopicCram=null,onBack,onHome,navActions,modeSwitcher=null,topBanner}){
  const hasGlobalNav=useHasPageChrome();
  const effectiveSubjectId=subjectId||subject;
  const storageKey='qbank-browse-position:'+encodeURIComponent(String(user?.id??'guest'))+':'+encodeURIComponent(subject);
  const similarGuide=useFeatureGuide('browse-similar',user?.id,{autoShow:true});
  const [saved]=useState(()=>readPosition(storageKey));
  const [keyword,setKeyword]=useState('');
  const [searchScope,setSearchScope]=useState('all');
  const [activePresetId,setActivePresetId]=useState('');
  const [activePresetName,setActivePresetName]=useState('');
  const [presetExcludedIds,setPresetExcludedIds]=useState([]);
  const [drawer,setDrawer]=useState(null);
  const customPresets=useMemo(()=>loadCustomTopicPresets(effectiveSubjectId),[effectiveSubjectId]);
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
  const directoryTransition=useSharedModalTransition({panelSelector:'#browse-directory'});
  const settingsTransition=useSharedModalTransition({panelSelector:'#browse-settings'});
  const toggleDrawer=(target,triggerEl)=>{
    if(drawer===target){
      const t=target==='directory'?directoryTransition:settingsTransition;
      t.close(()=>setDrawer(null));
      return;
    }
    const isOverlay=target==='directory'
      ?window.matchMedia('(max-width: 1023px)').matches
      :window.matchMedia('(max-width: 1279px)').matches;
    if(!drawer&&isOverlay){
      const t=target==='directory'?directoryTransition:settingsTransition;
      t.open(triggerEl,()=>setDrawer(target));
    }else{
      setDrawer(target);
    }
  };
  const closeDrawer=()=>{
    if(!drawer)return;
    const isOverlay=drawer==='directory'
      ?window.matchMedia('(max-width: 1023px)').matches
      :window.matchMedia('(max-width: 1279px)').matches;
    if(isOverlay){
      const t=drawer==='directory'?directoryTransition:settingsTransition;
      t.close(()=>setDrawer(null));
    }else{
      setDrawer(null);
    }
  };
  const [mobileToolbarOpen,setMobileToolbarOpen]=useState(false);
  const directoryRef=useRef(null);
  const [savedPosition,setSavedPosition]=useState(saved);
  const listRef=useRef(null),scrollRef=useRef(null),frameRef=useRef(0),positionRef=useRef(saved);
  const [virtualScrollTop,setVirtualScrollTop]=useState(0);
  const [viewportHeight,setViewportHeight]=useState(800);
  const [listOffsetTop,setListOffsetTop]=useState(0);
  const [measureVersion,setMeasureVersion]=useState(0);
  const measuredHeightsRef=useRef(new Map());
  const [privateDisplay,setPrivateDisplay]=useState([]);
  const [privateLoading,setPrivateLoading]=useState(Boolean(provider));
  const [privateError,setPrivateError]=useState('');
  const [privateRetry,setPrivateRetry]=useState(0);
  const favoriteList=useMemo(()=>provider?[...favoriteIds]:[],[provider,favoriteIds]);
  const wrongList=useMemo(()=>provider?[...wrongIds]:[],[provider,wrongIds]);
  const masteredList=useMemo(()=>provider?[...masteredIds]:[],[provider,masteredIds]);
  const historyForWorker=useMemo(()=>provider?attemptHistory.map(({id,questionId,action,isCorrect,objectiveCorrect,timestamp})=>({id,questionId,action,isCorrect,objectiveCorrect,timestamp})):[],[provider,attemptHistory]);
  useEffect(()=>{
    if(!provider)return;
    let active=true;
    setPrivateLoading(true);setPrivateError('');
    provider.browse({options:{keyword,searchScope,type,chapter,status,order,sort},favoriteIds:favoriteList,wrongIds:wrongList,masteredIds:masteredList,attemptHistory:historyForWorker}).then(result=>{
      if(!active)return;
      const next=(result.rows||[]).map(({id,chapterId,number,groupLabel})=>({row:{q:{id},chapterId:String(chapterId),number},groupLabel}));
      setPrivateDisplay(next);setCurrent(previous=>next.some(({row})=>row.number===previous)?previous:(next[0]?.row.number||1));
    }).catch(err=>{
      if(active){setPrivateDisplay([]);setPrivateError(err?.message||'读取私有题库速览失败');}
    }).finally(()=>{if(active)setPrivateLoading(false);});
    return ()=>{active=false;};
  },[provider,keyword,searchScope,type,chapter,status,order,sort,favoriteList,wrongList,masteredList,historyForWorker,privateRetry]);
  const publicRows=useMemo(()=>Object.entries(bank||{}).flatMap(([chapterId,questions])=>questions.map(q=>({q,chapterId}))).map((row,i)=>({...row,number:i+1})),[bank]);
  const rows=useMemo(()=>provider?privateDisplay.map(item=>item.row):publicRows,[provider,privateDisplay,publicRows]);
  const chapters=useMemo(()=>provider?chapterOptions.map(item=>[String(item.id),item.name]):[...new Map(publicRows.map(({q,chapterId})=>[chapterId,q.category||'章节 '+chapterId]))],[provider,chapterOptions,publicRows]);
  const unfiltered=(!provider||!privateLoading&&!privateError)&&order==='original'&&sort==='original'&&!keyword.trim()&&type==='all'&&chapter==='all'&&status==='all';
  const groups=useMemo(()=>!provider&&order==='similar'?groupSimilarQuestions(publicRows.map(row=>row.q)):[],[provider,publicRows,order]);
  const filtered=useMemo(()=>{
    if(provider)return rows;
    return rows.filter(({q,chapterId,number})=>(type==='all'||q.type===type)&&(chapter==='all'||chapterId===chapter)&&
      (status==='all'||status==='favorite'&&hasQuestionState(favoriteIds,q.id)||status==='wrong'&&hasQuestionState(wrongIds,q.id)||status==='unmastered'&&!hasQuestionState(masteredIds,q.id))&&
      matchesSearchKeyword(q,keyword,searchScope,number));
  },[provider,rows,keyword,searchScope,type,chapter,status,favoriteIds,wrongIds,masteredIds]);
  const compare=useMemo(()=>browseComparator(sort,stats,{masteredIds,favoriteIds}),[sort,stats,masteredIds,favoriteIds]);
  const display=useMemo(()=>provider?privateDisplay:arrangeBrowseRows({filtered,rows,groups,grouped:order==='similar',sort,compare}),[provider,privateDisplay,filtered,rows,groups,order,sort,compare]);
  const virtualOffsets=useMemo(()=>{
    const offsets=new Array(display.length+1);
    offsets[0]=0;
    for(let index=0;index<display.length;index++){
      offsets[index+1]=offsets[index]+(measuredHeightsRef.current.get(display[index].row.q.id)||BROWSE_ESTIMATED_ITEM_HEIGHT);
    }
    return offsets;
  },[display,measureVersion]);
  const localScrollTop=Math.max(0,virtualScrollTop-listOffsetTop);
  const firstVirtualIndex=display.length?findBrowseOffsetIndex(virtualOffsets,localScrollTop):0;
  const lastVirtualIndex=display.length?findBrowseOffsetIndex(virtualOffsets,localScrollTop+viewportHeight):0;
  const virtualStart=Math.max(0,firstVirtualIndex-BROWSE_OVERSCAN);
  const virtualEnd=Math.min(display.length,lastVirtualIndex+BROWSE_OVERSCAN+1);
  const visibleDisplay=display.slice(virtualStart,virtualEnd);
  const topSpacerHeight=virtualOffsets[virtualStart]||0;
  const bottomSpacerHeight=Math.max(0,(virtualOffsets[display.length]||0)-(virtualOffsets[virtualEnd]||0));
  const goTo=number=>{
    const index=display.findIndex(({row})=>row.number===number);
    if(index<0)return;
    const row=display[index].row;
    const top=Math.max(0,listOffsetTop+(virtualOffsets[index]||0)-(hasGlobalNav?64:0));
    scrollRef.current?.scrollTo({top,behavior:'instant'});
    setVirtualScrollTop(top);
    setCurrent(number);
    if(unfiltered&&row.q.id){
      const value={id:row.q.id,number};
      positionRef.current=value;writePosition(storageKey,value);setSavedPosition(value);
    }
    requestAnimationFrame(()=>{
      const el=listRef.current?.querySelector(':scope > [data-browse-number="'+number+'"]');
      el?.scrollIntoView({block:'start',behavior:'instant'});
    });
  };
  useLayoutEffect(()=>{
    cancelAnimationFrame(frameRef.current);
    if(scrollRef.current){
      scrollRef.current.scrollTop=0;
      setVirtualScrollTop(0);
    }
    setCurrent(display[0]?.row.number||1);
  },[keyword,type,chapter,status,order,sort]);
  useEffect(()=>()=>cancelAnimationFrame(frameRef.current),[]);
  const updateVirtualViewport=useCallback(()=>{
    const scroller=scrollRef.current;
    if(!scroller)return;
    setViewportHeight(scroller.clientHeight||window.innerHeight||800);
    const list=listRef.current;
    if(list)setListOffsetTop(list.getBoundingClientRect().top-scroller.getBoundingClientRect().top+scroller.scrollTop);
  },[]);
  useLayoutEffect(()=>{updateVirtualViewport();},[updateVirtualViewport,display.length,privateLoading,privateError,topBanner]);
  useEffect(()=>{
    const scroller=scrollRef.current;
    if(!scroller)return;
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(updateVirtualViewport):null;
    observer?.observe(scroller);
    window.addEventListener('resize',updateVirtualViewport);
    return ()=>{
      observer?.disconnect();
      window.removeEventListener('resize',updateVirtualViewport);
    };
  },[updateVirtualViewport]);
  const measureBrowseItem=useCallback((id,height)=>{
    const next=Math.max(1,Math.ceil(height));
    const previous=measuredHeightsRef.current.get(id);
    if(previous===undefined||Math.abs(previous-next)>1){
      measuredHeightsRef.current.set(id,next);
      setMeasureVersion(value=>value+1);
    }
  },[]);
  const handleScroll=()=>{
    cancelAnimationFrame(frameRef.current);
    frameRef.current=requestAnimationFrame(()=>{
      const list=listRef.current,scroller=scrollRef.current;
      if(!list||!scroller)return;
      setVirtualScrollTop(scroller.scrollTop);
      const items=Array.from(list.children).filter(item=>item.dataset.browseNumber);
      if(!items.length)return;
      const navInset=hasGlobalNav?64:2;
      const top=scroller.getBoundingClientRect().top+navInset;
      let low=0,high=items.length-1;
      while(low<high){const mid=(low+high)>>1;if(items[mid].getBoundingClientRect().bottom<=top)low=mid+1;else high=mid;}
      const el=items[low],number=Number(el.dataset.browseNumber);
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
  const maxQuestionNumber=provider?rows.reduce((max,row)=>Math.max(max,row.number),1):rows.length||1;
  const progress=display.length?Math.round((activeIndex+1)*100/display.length):0;
  const filterCount=Number(Boolean(keyword.trim()))+Number(searchScope!=='all')+Number(type!=='all')+Number(chapter!=='all')+Number(status!=='all');
  useEffect(()=>{
    const nav=directoryRef.current;
    const item=nav?.querySelector('[aria-current="true"]');
    if(!nav||!item||!nav.clientHeight)return;
    const rect=item.getBoundingClientRect(),outer=nav.getBoundingClientRect();
    if(rect.top<outer.top+16||rect.bottom>outer.bottom-16)
      nav.scrollTop+=rect.top-outer.top-(nav.clientHeight-rect.height)/2;
  },[visibleNumber,drawer,order,sort,filterCount]);
  useEffect(()=>{
    const protectClipboard=event=>{
      const list=listRef.current;
      const selection=window.getSelection?.();
      if(!list||!selection||selection.isCollapsed)return;
      let intersects=false;
      for(let index=0;index<selection.rangeCount;index++){
        try{if(selection.getRangeAt(index).intersectsNode(list)){intersects=true;break;}}catch{ /* ignore */ }
      }
      if(!intersects)return;
      event.preventDefault();
      const noise=makeBrowseClipboardNoise(selection.toString().length);
      try{
        event.clipboardData?.setData('text/plain',noise);
        event.clipboardData?.setData('text/html','<span>'+noise+'</span>');
      }catch{/* clipboard permissions vary by browser */}
    };
    document.addEventListener('copy',protectClipboard,true);
    document.addEventListener('cut',protectClipboard,true);
    return ()=>{
      document.removeEventListener('copy',protectClipboard,true);
      document.removeEventListener('cut',protectClipboard,true);
    };
  },[]);
  useEffect(()=>{
    if(!drawer&&!mobileToolbarOpen)return;
    const close=e=>{if(e.key==='Escape'){e.preventDefault();closeDrawer();setMobileToolbarOpen(false);}};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[drawer,mobileToolbarOpen]);
  const resetFilters=()=>{setKeyword('');setSearchScope('all');setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);setType('all');setChapter('all');setStatus('all');};
  const applyBrowsePreset=preset=>{
    setKeyword(preset.keyword||'');
    setSearchScope(preset.searchScope||preset.filters?.searchScope||'all');
    if(preset.filters){
      setType(preset.filters.type||'all');
      setChapter(preset.filters.lectureId?String(preset.filters.lectureId):'all');
      setStatus(preset.filters.onlyFavorites?'favorite':'all');
    }else{
      setType('all');
      setChapter('all');
      setStatus('all');
    }
    setPresetExcludedIds(Array.isArray(preset.excludedIds)?preset.excludedIds:[]);
    setActivePresetId(preset.id||'');
    setActivePresetName(preset.name||'');
  };
  const presetExcludedSet=useMemo(()=>new Set(presetExcludedIds),[presetExcludedIds]);
  const allDisplayIds=useMemo(()=>display.map(({row})=>row.q.id).filter(Boolean),[display]);
  const displayIds=useMemo(()=>presetExcludedSet.size?allDisplayIds.filter(id=>!presetExcludedSet.has(id)):allDisplayIds,[allDisplayIds,presetExcludedSet]);
  const excludedInDisplayCount=allDisplayIds.length-displayIds.length;
  const backToTop=()=>{scrollRef.current?.scrollTo({top:0,behavior:'instant'});setVirtualScrollTop(0);if(display[0])setCurrent(display[0].row.number);};
  const orderButtons=[[ 'original','逐题浏览',ListOrdered ],[ 'similar','相似题聚合',Layers ]];
  const guideProps={
    visible:similarGuide.visible,
    placement:'bottom-start',
    title:'相似题可以放在一起看',
    description:'开启「相似题聚合」，把相近考点集中浏览，便于对比归纳；未归组的题目也不会遗漏。',
    actionLabel:'试试聚合',
    onAction:()=>{setOrder('similar');similarGuide.dismiss();},
    onDismiss:similarGuide.dismiss,
    testId:'guide-browse-similar',
  };
  const orderSwitch=<div className="relative">
    <div role="group" aria-label="题目排列方式" className="flex min-w-0 items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {orderButtons.map(([value,label,Icon])=><button key={value} type="button" aria-pressed={order===value} onClick={()=>{setOrder(value);if(value==='similar')similarGuide.dismiss();}} className={'flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold transition-colors sm:px-3 sm:text-sm '+(order===value?'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300':'text-slate-500 dark:text-slate-400')}><Icon size={15} className="shrink-0"/>{label}</button>)}
    </div>
    <FeatureGuide {...guideProps}/>
  </div>;
  const navOrderSwitch=<div className="relative">
    <div role="group" aria-label="题目排列方式" className="flex items-center gap-0.5">
      {orderButtons.map(([value,label,Icon])=><button key={value} type="button" aria-pressed={order===value} onClick={()=>{setOrder(value);if(value==='similar')similarGuide.dismiss();}} className={'qb-press inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/60 xl:text-sm '+(order===value?'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300':'text-slate-600 hover:bg-slate-900/[.05] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white')}><Icon size={14} className="shrink-0" aria-hidden="true"/><span>{label}</span></button>)}
    </div>
    <FeatureGuide {...guideProps}/>
  </div>;
  const sortLabel=BROWSE_SORTS.find(([value])=>value===sort)?.[1]||'原始题号';
  const toggleRows=[[showAnswers,setShowAnswers,'显示答案'],[showOptions,setShowOptions,'显示选项'],[showAnalysis,setShowAnalysis,'显示解析']];
  const browseShortName=subjectShortName||subjectName;
  const navTitle=browseShortName?`${browseShortName}-题库速览`:'题库速览';
  return <>
    {hasGlobalNav&&<PageNav
      layoutMode="full"
      activeTab="/square"
      onHome={onHome}
      navActions={navActions}
      back={{label:'返回科目主页',onClick:onBack}}
      title={modeSwitcher ? (
        browseShortName ? (
          <span className="flex min-w-0 items-center gap-1.5" title={subjectName||browseShortName}>
            <BookOpen size={15} className="app-nav-bank-icon shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true"/>
            <span className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[0.9375rem] dark:text-slate-100">{browseShortName}</span>
          </span>
        ) : null
      ) : (
        <div className="flex w-full min-w-0 items-center justify-center gap-1.5" title={navTitle}>
          <Eye size={15} className="app-nav-bank-icon shrink-0 text-indigo-500 dark:text-indigo-400" aria-hidden="true"/>
          <h1 className="min-w-0 truncate text-sm font-semibold text-slate-900 sm:text-[0.9375rem] dark:text-slate-100">{navTitle}</h1>
        </div>
      )}
      modeSwitcher={modeSwitcher ? { ...modeSwitcher, heading: navTitle } : undefined}
      centerExtra={navOrderSwitch}
      actions={
        <>
          <button
            type="button"
            onClick={()=>setMobileToolbarOpen(v=>!v)}
            aria-expanded={mobileToolbarOpen}
            aria-controls="browse-mobile-toolbar"
            aria-label={mobileToolbarOpen?'收起速览工具栏':'展开速览工具栏'}
            className={ICON_BUTTON+' relative inline-flex lg:hidden'}
          >
            <ChevronDown size={18} className={'transition-transform duration-200 '+(mobileToolbarOpen?'rotate-180':'')} aria-hidden="true"/>
            {filterCount>0&&!mobileToolbarOpen&&<span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500"/>}
          </button>
          <button type="button" aria-label="筛选与阅读设置" title="筛选与阅读设置" aria-controls="browse-settings" aria-expanded={drawer==='settings'} onClick={e=>toggleDrawer('settings',e.currentTarget)} className={ICON_BUTTON+' relative hidden lg:inline-flex xl:hidden'}>
            <SlidersHorizontal size={18} aria-hidden="true"/>
            {filterCount>0&&<span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500"/>}
          </button>
        </>
      }
    />}
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-slate-100 dark:bg-slate-950" data-testid="bank-browse" data-private-browse={provider?true:undefined}>
      {hasGlobalNav&&mobileToolbarOpen&&(
        <div
          id="browse-mobile-toolbar"
          className="fixed inset-x-3 top-[calc(var(--qbank-nav-offset)+0.375rem)] z-30 mx-auto flex max-w-2xl items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 p-1.5 shadow-pop backdrop-blur-2xl dark:border-slate-700/80 dark:bg-slate-900/80 lg:hidden"
        >
          <div className="relative min-w-0 flex-1">
            <div role="group" aria-label="题目排列方式" className="flex min-w-0 items-center gap-0.5 rounded-full bg-slate-100/90 p-0.5 dark:bg-slate-800/90">
              {orderButtons.map(([value,label,Icon])=><button key={value} type="button" aria-pressed={order===value} onClick={()=>{setOrder(value);if(value==='similar')similarGuide.dismiss();}} className={'qb-press flex h-8 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors '+(order===value?'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300':'text-slate-500 dark:text-slate-400')}><Icon size={14} className="shrink-0" aria-hidden="true"/><span>{label}</span></button>)}
            </div>
            <FeatureGuide {...guideProps}/>
          </div>
          <span className="shrink-0 px-1 text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400" aria-label="当前浏览位置">{activeIndex+1}/{display.length}</span>
          <button type="button" aria-label="题目目录" aria-controls="browse-directory" aria-expanded={drawer==='directory'} onClick={e=>{setMobileToolbarOpen(false);toggleDrawer('directory',e.currentTarget);}} className={ICON_BUTTON+' !h-9 !w-9'}><ListOrdered size={18} aria-hidden="true"/></button>
          <button type="button" aria-label="筛选与阅读设置" aria-controls="browse-settings" aria-expanded={drawer==='settings'} onClick={e=>{setMobileToolbarOpen(false);toggleDrawer('settings',e.currentTarget);}} className={ICON_BUTTON+' relative !h-9 !w-9'}><SlidersHorizontal size={17} aria-hidden="true"/>{filterCount>0&&<span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500"/>}</button>
        </div>
      )}
      {!hasGlobalNav&&(
        <>
          {topBanner}
          <header className="z-10 shrink-0 border-b border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex min-w-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5 lg:px-6 lg:py-3 [@media(max-height:500px)]:py-1">
              <button type="button" aria-label="返回科目主页" onClick={onBack} className={iconButton}><ArrowLeft size={21}/></button>
              <div className="min-w-0 flex-1 lg:flex lg:items-center lg:gap-3">
                <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100 lg:text-lg">题库速览</h1>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400 lg:border-l lg:border-slate-200 lg:pl-3 lg:dark:border-slate-700 lg:text-sm">{subjectName}</p>
              </div>
              <div className="hidden w-72 shrink-0 lg:block xl:w-80">{orderSwitch}</div>
              <button type="button" aria-label="题目目录" aria-controls="browse-directory" aria-expanded={drawer==='directory'} onClick={e=>toggleDrawer('directory',e.currentTarget)} className={iconButton+' lg:hidden'}><ListOrdered size={20}/></button>
              <button type="button" aria-label="筛选与阅读设置" aria-controls="browse-settings" aria-expanded={drawer==='settings'} onClick={e=>toggleDrawer('settings',e.currentTarget)} className={iconButton+' relative xl:hidden'}><SlidersHorizontal size={19}/>{filterCount>0&&<span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-indigo-500"/>}</button>
              <FullscreenButton className={iconButton} size={20}/>
            </div>
            <div className="flex items-center gap-2 px-3 pb-2 sm:px-5 lg:hidden"><div className="min-w-0 flex-1">{orderSwitch}</div><span className="shrink-0 text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400" aria-label="当前浏览位置">{activeIndex+1}/{display.length}</span></div>
            <div className="h-1 overflow-hidden bg-slate-100 dark:bg-slate-800" aria-hidden="true"><div className="h-full rounded-r-full bg-indigo-500 transition-[width] duration-200 motion-reduce:transition-none" style={{width:progress+'%'}}/></div>
          </header>
        </>
      )}

    <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
      {drawer&&<button type="button" aria-label="关闭面板" onClick={closeDrawer} style={{viewTransitionName:'modal-backdrop'}} className={'qbank-modal-backdrop qbank-browse-backdrop absolute inset-0 z-20 bg-slate-950/45 '+(drawer==='directory'?'lg:hidden':'xl:hidden')}/>}
      <aside id="browse-directory" className={'min-h-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:static lg:z-auto lg:mb-3 lg:ml-3 lg:flex lg:w-64 lg:shrink-0 lg:overflow-hidden lg:rounded-[1.5rem] lg:border lg:border-slate-200/80 lg:bg-white/95 lg:shadow-card lg:backdrop-blur-md dark:lg:border-slate-800 dark:lg:bg-slate-900/95 2xl:w-72 '+(hasGlobalNav?'lg:mt-[calc(var(--qbank-nav-offset)+0.75rem)] ':'lg:mt-3 ')+(drawer==='directory'?`absolute ${hasGlobalNav?'top-[calc(var(--qbank-nav-offset)+0.5rem)] bottom-3':'inset-y-3'} left-3 z-30 flex w-[min(86vw,20rem)] overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white/95 shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95`:'hidden')}>
        <div className="shrink-0 border-b border-slate-100 p-4 dark:border-slate-800 [@media(max-height:500px)]:p-2">
          <div className="mb-3 [@media(max-height:500px)]:mb-1 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100"><ListOrdered size={18} className="text-indigo-500"/>题目目录</h2><button type="button" onClick={closeDrawer} aria-label="关闭目录" className={iconButton+' lg:hidden'}><X size={19}/></button></div>
          <div className="flex items-end justify-between gap-2 [@media(max-height:500px)]:hidden"><span className="text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">{activeIndex+1}<span className="ml-1 text-sm font-medium text-slate-400">/ {display.length}</span></span><span className="text-xs text-slate-500">浏览位置</span></div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 [@media(max-height:500px)]:hidden"><div className="h-full rounded-full bg-indigo-500 transition-[width] motion-reduce:transition-none" style={{width:progress+'%'}}/></div>
          <form onSubmit={e=>{jumpTo(e);if(filtered.some(row=>row.number===Number(jump)))setDrawer(null);}} className="mt-4 flex items-center gap-2 [@media(max-height:500px)]:mt-1">
            <input aria-label="跳转题号" type="number" min="1" max={maxQuestionNumber} value={jump} onChange={e=>setJump(e.target.value)} placeholder="原题号" className={fieldClass+' w-0 flex-1'}/>
            <button type="submit" disabled={!filtered.some(r=>r.number===Number(jump))} className={buttonClass+' shrink-0 disabled:opacity-40'}>跳转</button>
          </form>
          {unfiltered&&savedRow&&savedRow.number>1&&<button type="button" onClick={()=>{goTo(savedRow.number);setDrawer(null);}} className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 [@media(max-height:500px)]:hidden">继续第 {savedRow.number} 题<ChevronRight size={16}/></button>}
        </div>
        <nav ref={directoryRef} aria-label="题号导航" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <div className="grid grid-cols-5 gap-2">
            {display.map(({row,groupLabel})=><div key={row.q.id} className="contents">
              {groupLabel&&<div className="col-span-full mt-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"><Layers size={13}/>{groupLabel}</div>}
              <button type="button" aria-label={'第 '+row.number+' 题'} aria-current={row.number===visibleNumber?'true':undefined} onClick={()=>{goTo(row.number);setDrawer(null);}} className={'flex aspect-square min-h-9 items-center justify-center rounded-lg text-xs font-bold tabular-nums transition-colors sm:text-sm '+(row.number===visibleNumber?'bg-indigo-600 text-white shadow-sm':'bg-slate-50 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-800')}>{row.number}</button>
            </div>)}
          </div>
          {!display.length&&<p className="py-8 text-center text-sm text-slate-400">{privateLoading?'正在读取目录…':privateError?'目录读取失败':'暂无匹配题目'}</p>}
        </nav>
        <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800 [@media(max-height:500px)]:p-1.5"><button type="button" onClick={()=>{backToTop();setDrawer(null);}} className={buttonClass+' w-full'}><ArrowUp size={16}/>回到顶部</button></div>
      </aside>

      <main ref={scrollRef} onScroll={handleScroll} className={'min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-8 sm:px-5 lg:px-6 2xl:px-10 '+(hasGlobalNav?'pt-[calc(var(--qbank-nav-offset)+0.75rem)] scroll-pt-[calc(var(--qbank-nav-offset)+0.75rem)] lg:pt-[calc(var(--qbank-nav-offset)+1.25rem)] lg:scroll-pt-[calc(var(--qbank-nav-offset)+1.25rem)]':'pt-3 sm:pt-5 lg:pt-6')} data-testid="bank-browse-scroll">
        <div className="mx-auto w-full max-w-4xl">
          {hasGlobalNav&&topBanner&&<div className="mb-3 overflow-hidden rounded-xl border border-indigo-100 dark:border-indigo-900">{topBanner}</div>}
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2 px-1 sm:mb-4">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300"><span className="hidden text-indigo-500 sm:inline-flex"><Eye size={18}/></span><span className="truncate">{order==='similar'?'相似题聚合':'连续阅读'}</span><span className="shrink-0 text-xs font-medium text-slate-400">· {display.length} 题</span></div>
            <button type="button" aria-label="更改排序" onClick={e=>toggleDrawer('settings',e.currentTarget)} className="min-w-0 truncate rounded-lg bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300 xl:hidden">{sortLabel}{filterCount>0?' · 筛选 '+filterCount:''}</button>
            <span className="hidden text-xs font-medium text-indigo-600 dark:text-indigo-400 xl:block">{sortLabel}</span>
            <span className="hidden shrink-0 text-xs text-slate-400 lg:block">浏览不计入掌握度</span>
          </div>
          {unfiltered&&initialRow&&initialRow.number>1&&<button type="button" onClick={()=>goTo(initialRow.number)} className="mb-3 flex w-full items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/80 px-4 py-3 text-sm font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300 lg:hidden">继续第 {initialRow.number} 题<ChevronRight size={16}/></button>}
          {privateLoading&&<p role="status" className="py-4 text-center text-sm text-slate-500">正在读取题目目录…</p>}
          {privateError&&<div role="alert" className="mb-3 rounded-xl border border-red-200 p-3 text-sm text-red-600 dark:border-red-900 dark:text-red-300">{privateError} <button type="button" className="underline" onClick={()=>setPrivateRetry(v=>v+1)}>重试</button></div>}
          <div
            ref={listRef}
            className="select-none"
            style={{WebkitUserSelect:'none',userSelect:'none',WebkitTouchCallout:'none'}}
            onContextMenu={event=>event.preventDefault()}
            onDragStart={event=>event.preventDefault()}
            data-testid="bank-browse-list"
            data-virtualized="true"
          >
            {topSpacerHeight>0&&<div aria-hidden="true" style={{height:topSpacerHeight}}/>}
            {visibleDisplay.map(({row,groupLabel})=>{
              const cardProps={row,groupLabel,showAnswers,showOptions,showAnalysis,favorite:hasQuestionState(favoriteIds,row.q.id),onToggleFavorite,sort,stats:statsFor(stats,row.q.id)};
              return <BrowseVirtualItem key={row.q.id} row={row} onMeasure={measureBrowseItem}>
                {provider?<LazyPrivateBrowseCard {...cardProps} provider={provider} scrollRef={scrollRef}/>:<BrowseCard {...cardProps}/>}
              </BrowseVirtualItem>;
            })}
            {bottomSpacerHeight>0&&<div aria-hidden="true" style={{height:bottomSpacerHeight}}/>}
          </div>
          {!privateLoading&&!privateError&&<p className="py-8 text-center text-sm text-slate-400">{display.length?'已到达题库末尾':'暂无符合条件的题目'}</p>}
        </div>
      </main>

      <aside id="browse-settings" className={'min-h-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 xl:static xl:z-auto xl:mb-3 xl:mr-3 xl:flex xl:w-64 xl:shrink-0 xl:overflow-hidden xl:rounded-[1.5rem] xl:border xl:border-slate-200/80 xl:bg-white/95 xl:shadow-card xl:backdrop-blur-md dark:xl:border-slate-800 dark:xl:bg-slate-900/95 2xl:w-72 '+(hasGlobalNav?'xl:mt-[calc(var(--qbank-nav-offset)+0.75rem)] ':'xl:mt-3 ')+(drawer==='settings'?`absolute ${hasGlobalNav?'top-[calc(var(--qbank-nav-offset)+0.5rem)] bottom-3':'inset-y-3'} right-3 z-30 flex w-[min(90vw,22rem)] overflow-hidden rounded-[1.5rem] border border-slate-200/80 bg-white/95 shadow-xl backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/95`:'hidden')}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 p-4 dark:border-slate-800"><h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100"><SlidersHorizontal size={18} className="text-indigo-500"/>阅读设置</h2><button type="button" aria-label="关闭阅读设置" onClick={closeDrawer} className={iconButton+' xl:hidden'}><X size={19}/></button></div>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">排序方式</h3>
            <select aria-label="题目排序方式" className={fieldClass+' w-full'} value={sort} onChange={e=>setSort(e.target.value)}>{BROWSE_SORTS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
            {order==='similar'&&sort!=='original'&&<p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">按组内最优先题目排列相似组，组内也按此排序；其他题目集中在后面。</p>}
          </section>
          <section className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">题目筛选</h3>{filterCount>0&&<button type="button" onClick={resetFilters} className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">重置</button>}</div>
            <label className="relative block"><Search size={16} className="absolute left-3 top-3.5 text-slate-400"/><input aria-label="搜索题目" value={keyword} onChange={e=>{setKeyword(e.target.value);setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);}} placeholder="空格分隔多关键词、题号" className={fieldClass+' w-full pl-9'}/></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">搜题范围<select aria-label="搜题范围" className={fieldClass+' mt-1 w-full'} value={searchScope} onChange={e=>{setSearchScope(e.target.value);setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);}}>{SEARCH_SCOPE_OPTIONS.map(opt=><option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></label>
            <div className="flex flex-wrap gap-1.5">
              {[...BUILTIN_TOPIC_PRESETS,...customPresets].map(preset=>(
                <button key={preset.id} type="button" onClick={()=>applyBrowsePreset(preset)} className={`rounded-full border px-2 py-0.5 text-xs font-medium transition ${activePresetId===preset.id?'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300':'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`} title={`关键词：${preset.keyword}`}>{preset.name}</button>
              ))}
            </div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">题型<select aria-label="筛选题型" className={fieldClass+' mt-1 w-full'} value={type} onChange={e=>{setType(e.target.value);setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);}}><option value="all">全部题型</option>{types.map(t=><option key={t} value={t}>{getQuestionTypeLabel(t)}题</option>)}</select></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">章节<select aria-label="筛选章节" className={fieldClass+' mt-1 w-full'} value={chapter} onChange={e=>{setChapter(e.target.value);setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);}}><option value="all">全部章节</option>{chapters.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">学习状态<select aria-label="筛选学习状态" className={fieldClass+' mt-1 w-full'} value={status} onChange={e=>{setStatus(e.target.value);setActivePresetId('');setActivePresetName('');setPresetExcludedIds([]);}}><option value="all">全部状态</option><option value="favorite">收藏</option><option value="wrong">错题</option><option value="unmastered">未掌握</option></select></label>
            {excludedInDisplayCount>0&&(
              <div className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <span>已按预设剔除 {excludedInDisplayCount} 题</span>
                <button type="button" onClick={()=>setPresetExcludedIds([])} className="shrink-0 font-semibold underline">恢复全部</button>
              </div>
            )}
            {(onStartTopicQuiz||onStartTopicCram)&&displayIds.length>0&&(
              <div className="grid grid-cols-1 gap-2 pt-2">
                {onStartTopicQuiz&&<button type="button" onClick={()=>{closeDrawer();onStartTopicQuiz(displayIds,{mode:'quiz',shuffle:true});}} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"><Play size={13} aria-hidden="true"/>刷当前 {displayIds.length} 题</button>}
                {onStartTopicCram&&<button type="button" onClick={()=>{closeDrawer();onStartTopicCram(displayIds,activePresetName||'速览专题');}} className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"><Zap size={13} aria-hidden="true"/>突击当前 {displayIds.length} 题</button>}
              </div>
            )}
          </section>
          <section className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">显示内容</h3>
            {toggleRows.map(([checked,set,label])=><label key={label} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium text-slate-700 dark:bg-slate-800/60 dark:text-slate-200"><span>{label}</span><input type="checkbox" role="switch" checked={checked} onChange={e=>set(e.target.checked)} className="peer sr-only"/><span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 dark:bg-slate-600"/></label>)}
          </section>
        </div>
        <div className="shrink-0 border-t border-slate-100 p-4 dark:border-slate-800">
          <button type="button" onClick={closeDrawer} className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 xl:hidden">查看 {display.length} 道题</button>
          <p className="hidden text-xs leading-relaxed text-slate-400 xl:block">仅调整阅读方式，不改变题目答案及学习记录。</p>
        </div>
      </aside>
    </div>
  </div>
  </>;
}
