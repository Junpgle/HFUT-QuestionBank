import {memo,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowUp,Bookmark,Check,ListOrdered,Search} from 'lucide-react';
import {FullscreenButton} from './FullscreenButton';
import {Markdown} from './Markdown';
import {MemoryKeywordText} from './MemoryKeywordText';
import {getQuestionTypeLabel,getQuestionTypeBadgeClass} from '../utils/questionType';
import {answerTexts,groupSimilarQuestions} from '../utils/questionSearch';
import {parseFillAnswer} from '../utils/fillAnswer';

const types=['single','multiple','judgment','fill','big'];
const buttonClass='rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800';
const fieldClass='min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';
const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().trim();
const readPosition=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const writePosition=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* storage may be unavailable */}};

function RichText({value,keywords}){
  const text=String(value??'');
  return /!\[|\|[^\n]+\|/.test(text)
    ? <Markdown content={text} memoryKeywords={keywords}/>
    : <span className="whitespace-pre-wrap break-words"><MemoryKeywordText text={text} keywords={keywords}/></span>;
}

const BrowseCard=memo(function BrowseCard({row,groupLabel,showAnswers,showOptions,showAnalysis,favorite,onToggleFavorite}){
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
    className="rounded-2xl border border-slate-200 bg-white p-4 md:p-6 dark:border-slate-800 dark:bg-slate-900"
    style={{contentVisibility:'auto',containIntrinsicSize:'auto 260px'}}>
    {groupLabel&&<div className="mb-3 border-b border-teal-100 pb-2 text-sm font-bold text-teal-700 dark:border-teal-900 dark:text-teal-300">{groupLabel}</div>}
    <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
      <span className="font-bold text-slate-500 dark:text-slate-400">第 {number} 题</span>
      <span className={'rounded-md px-2 py-1 font-bold '+getQuestionTypeBadgeClass(q.type)}>{getQuestionTypeLabel(q.type)}题</span>
      <span className="min-w-0 break-words text-slate-500 dark:text-slate-400">{q.category}</span>
      {q.masteryEligible===false&&<span className="rounded-md bg-amber-50 px-2 py-1 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">答案有争议</span>}
      <button type="button" onClick={()=>onToggleFavorite(q.id)} aria-pressed={favorite} aria-label={favorite?'取消收藏':'收藏此题'} className={'ml-auto rounded-lg p-2 '+(favorite?'text-amber-500':'text-slate-400 hover:text-amber-500')}><Bookmark size={19} fill={favorite?'currentColor':'none'}/></button>
    </div>
    <div className="mb-3 text-base font-semibold leading-relaxed md:text-lg"><RichText value={q.question} keywords={keywords}/></div>
    {objective&&showOptions&&<div className="space-y-1.5">
      {options.map((opt,i)=>{
        const correct=visible&&indices.includes(i);
        return <div key={i} className={'flex items-start gap-2 rounded-lg px-3 py-2 text-sm '+(correct?'bg-green-50 font-medium text-green-800 dark:bg-green-950/40 dark:text-green-300':'text-slate-600 dark:text-slate-300')}>
          <span className="shrink-0 font-semibold">{String.fromCharCode(65+i)}.</span><div className="min-w-0 flex-1"><RichText value={opt} keywords={correct?keywords:undefined}/></div>{correct&&<Check size={16} className="shrink-0"/>}
        </div>;
      })}
    </div>}
    {visible?<div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm leading-relaxed text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
      <span className="font-bold">答案：</span>{answers.length?answers.map((answer,i)=><div key={i} className="inline"><RichText value={(objective&&indices[i]!=null?String.fromCharCode(65+indices[i])+'. ':'')+answer} keywords={keywords}/>{i<answers.length-1?'；':''}</div>):'暂无答案'}
      {!showAnswers&&<button type="button" className="ml-3 underline" onClick={()=>setRevealed(false)}>隐藏</button>}
    </div>:<button type="button" className={buttonClass+' mt-3'} onClick={()=>setRevealed(true)}>揭晓答案</button>}
    {visible&&(showAnalysis||q.masteryEligible===false)&&<div className="mt-3 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
      <div className="mb-1 font-semibold text-indigo-700 dark:text-indigo-300">答案解析</div>
      <Markdown content={q.explanation||'暂无解析'} memoryKeywords={keywords}/>
      {q.explanationCorrection?.contributor&&<p className="mt-2 text-xs text-slate-500">感谢 {q.explanationCorrection.contributor} 帮助勘误</p>}
    </div>}
  </article>;
});

export function QuestionBankBrowse({bank,subject,subjectName,user,favoriteIds,wrongIds,masteredIds,onToggleFavorite,onBack}){
  const storageKey='qbank-browse-position:'+encodeURIComponent(String(user?.id??'guest'))+':'+encodeURIComponent(subject);
  const [saved]=useState(()=>readPosition(storageKey));
  const [keyword,setKeyword]=useState('');
  const [order,setOrder]=useState('original');
  const [type,setType]=useState('all');
  const [chapter,setChapter]=useState('all');
  const [status,setStatus]=useState('all');
  const [showAnswers,setShowAnswers]=useState(true);
  const [showOptions,setShowOptions]=useState(true);
  const [showAnalysis,setShowAnalysis]=useState(false);
  const [current,setCurrent]=useState(1);
  const [jump,setJump]=useState('');
  const [savedPosition,setSavedPosition]=useState(saved);
  const listRef=useRef(null),scrollRef=useRef(null),frameRef=useRef(0),positionRef=useRef(saved);
  const rows=useMemo(()=>Object.entries(bank||{}).flatMap(([chapterId,questions])=>questions.map(q=>({q,chapterId}))).map((row,i)=>({...row,number:i+1})),[bank]);
  const chapters=useMemo(()=>[...new Map(rows.map(({q,chapterId})=>[chapterId,q.category||'章节 '+chapterId]))],[rows]);
  const unfiltered=order==='original'&&!keyword.trim()&&type==='all'&&chapter==='all'&&status==='all';
  const groups=useMemo(()=>order==='similar'?groupSimilarQuestions(rows.map(row=>row.q)):[],[rows,order]);
  const filtered=useMemo(()=>{
    const term=normalize(keyword);
    return rows.filter(({q,chapterId,number})=>(type==='all'||q.type===type)&&(chapter==='all'||chapterId===chapter)&&
      (status==='all'||status==='favorite'&&favoriteIds.has(q.id)||status==='wrong'&&wrongIds.has(q.id)||status==='unmastered'&&!masteredIds.has(q.id))&&
      (!term||String(number)===term||normalize([q.question,...(q.options||[]),q.explanation].join('\n')).includes(term)));
  },[rows,keyword,type,chapter,status,favoriteIds,wrongIds,masteredIds]);
  const display=useMemo(()=>{
    if(order==='original')return filtered.map(row=>({row,groupLabel:null}));
    const visible=new Set(filtered.map(row=>row.number));
    const result=[],singles=[];
    let groupNumber=0;
    for(const group of groups){
      const members=group.map(i=>rows[i]).filter(row=>visible.has(row.number));
      if(members.length<2){singles.push(...members);continue;}
      groupNumber++;
      members.forEach((row,i)=>result.push({row,groupLabel:i===0?'相似题组 '+groupNumber+' · '+members.length+' 题':null}));
    }
    singles.sort((a,b)=>a.number-b.number).forEach((row,i)=>result.push({row,groupLabel:i===0?'其他题目 · '+singles.length+' 题':null}));
    return result;
  },[order,groups,rows,filtered]);
  const goTo=number=>{
    const el=listRef.current?.querySelector('[data-browse-number="'+number+'"]');
    if(el){el.scrollIntoView({block:'start',behavior:'instant'});setCurrent(number);if(unfiltered&&el.dataset.browseId){const value={id:el.dataset.browseId,number};positionRef.current=value;writePosition(storageKey,value);setSavedPosition(value);}}
  };
  useLayoutEffect(()=>{
    cancelAnimationFrame(frameRef.current);
    if(scrollRef.current)scrollRef.current.scrollTop=0;
  },[keyword,type,chapter,status,order]);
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
  const jumpTo=e=>{e.preventDefault();const n=Number(jump);if(filtered.some(row=>row.number===n))goTo(n);};
  return <div className="mx-auto flex h-full max-w-5xl flex-col bg-slate-50 dark:bg-slate-950" data-testid="bank-browse">
    <header className="shrink-0 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-800 dark:bg-slate-900 md:px-6">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="返回科目主页" onClick={onBack} className={buttonClass}><ArrowLeft size={20}/></button>
        <div className="min-w-0 flex-1"><h1 className="truncate text-base font-bold md:text-xl">{subjectName} · 题库速览</h1><p className="text-xs text-slate-500 dark:text-slate-400">共 {rows.length} 题 · 连续阅读，不计答题进度</p></div>
        <FullscreenButton/>
      </div>
      <div role="group" aria-label="题目排列方式" className="mt-3 flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {[['original','原始顺序'],['similar','相似题聚合']].map(([value,label])=><button key={value} type="button" aria-pressed={order===value} onClick={()=>setOrder(value)} className={'flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors '+(order===value?'bg-white text-teal-700 shadow-sm dark:bg-slate-900 dark:text-teal-300':'text-slate-500 dark:text-slate-400')}>{label}</button>)}
      </div>
      {order==='similar'&&<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">按题干与答案特征自动聚合，仅调整浏览顺序，不合并题目。</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[130px] flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input aria-label="搜索题目" value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="搜索题目、题号" className={fieldClass+' w-full pl-9'}/></label>
        <select aria-label="筛选题型" className={fieldClass} value={type} onChange={e=>setType(e.target.value)}><option value="all">全部题型</option>{types.map(t=><option key={t} value={t}>{getQuestionTypeLabel(t)}题</option>)}</select>
        <select aria-label="筛选章节" className={fieldClass+' max-w-[45%]'} value={chapter} onChange={e=>setChapter(e.target.value)}><option value="all">全部章节</option>{chapters.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
        <select aria-label="筛选学习状态" className={fieldClass} value={status} onChange={e=>setStatus(e.target.value)}><option value="all">全部状态</option><option value="favorite">收藏</option><option value="wrong">错题</option><option value="unmastered">未掌握</option></select>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {[[showAnswers,setShowAnswers,'答案'],[showOptions,setShowOptions,'选项'],[showAnalysis,setShowAnalysis,'解析']].map(([checked,set,label])=><label key={label} className="flex items-center gap-1.5"><input type="checkbox" checked={checked} onChange={e=>set(e.target.checked)} className="accent-teal-600"/>{label}</label>)}
        <span className="ml-auto text-xs tabular-nums text-slate-500">{filtered.length} 题 · {filtered.length?'第 '+(display.some(({row})=>row.number===current)?current:display[0]?.row.number)+' 题':'无匹配'}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <form onSubmit={jumpTo} className="flex items-center gap-1.5"><ListOrdered size={17} className="text-slate-400"/><input aria-label="跳转题号" type="number" min="1" max={rows.length||1} value={jump} onChange={e=>setJump(e.target.value)} placeholder="题号" className={fieldClass+' w-20'}/><button type="submit" disabled={!filtered.some(r=>r.number===Number(jump))} className={buttonClass+' disabled:opacity-40'}>跳转</button></form>
        {unfiltered&&savedRow&&savedRow.number>1&&<button type="button" onClick={()=>goTo(savedRow.number)} className={buttonClass+' text-teal-700 dark:text-teal-300'}>继续第 {savedRow.number} 题</button>}
        <button type="button" className={buttonClass+' ml-auto flex items-center gap-1'} onClick={()=>{scrollRef.current?.scrollTo({top:0,behavior:'instant'});if(display[0])setCurrent(display[0].row.number);}}><ArrowUp size={16}/>顶部</button>
      </div>
    </header>
    <main ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 md:p-6">
      <div ref={listRef} className="space-y-3" data-testid="bank-browse-list">
        {display.map(({row,groupLabel})=><BrowseCard key={row.q.id} row={row} groupLabel={groupLabel} showAnswers={showAnswers} showOptions={showOptions} showAnalysis={showAnalysis} favorite={favoriteIds.has(row.q.id)} onToggleFavorite={onToggleFavorite}/>)}
      </div>
      <p className="py-8 text-center text-sm text-slate-400">{filtered.length?'已到达题库末尾':'暂无符合条件的题目'}</p>
    </main>
  </div>;
}
