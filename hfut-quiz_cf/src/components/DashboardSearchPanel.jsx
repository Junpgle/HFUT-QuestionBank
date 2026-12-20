import {useMemo,useRef,useState} from 'react';
import {useLazyPrivateQuestion} from '../utils/useLazyPrivateQuestion.js';
import {blockPrivateQuestionCopy} from '../utils/privateQuestionCopy.js';
import {useResultReflow} from '../utils/studyMotion';
import {defaultSearchFilters, matchingOptions} from '../utils/questionSearch';
import {
  BUILTIN_TOPIC_PRESETS,
  SEARCH_SCOPE_OPTIONS,
  loadCustomTopicPresets,
  saveCustomTopicPreset,
  deleteCustomTopicPreset,
} from '../utils/topicPresets.js';
import {buttonClasses, SELECT_CLASS} from './ui/styles.js';
import { Search, Star, X, SlidersHorizontal, ChevronDown, RotateCcw, Loader2, Play, BookOpen, Zap, BookmarkPlus, Tag } from 'lucide-react';
import { getQuestionTypeLabel } from '../utils/questionType';

function SearchResultItem({res,idx,provider,scrollRef,searchKeyword,favoriteIds,onOpen,mobile=false,embedded=false,currentQuestionId=null,selectable=false,selected=true,onToggleSelect}){
  const {hostRef,question,error,retry}=useLazyPrivateQuestion(provider,provider?res.id:null,scrollRef,'240px 0px');
  const item=provider?question:res;
  const resultKey=String(res.id??idx);
  const isCurrent=Boolean(item&&currentQuestionId!=null&&item.id===currentQuestionId);
  const matched=item?matchingOptions(item,searchKeyword):[];

  if(embedded){
    const compareCardKey=`search:${res.id??resultKey}`;
    return <div ref={provider?hostRef:undefined} onCopy={provider?blockPrivateQuestionCopy:undefined} className={provider?'select-none':''} data-qbank-result-key={resultKey}>
      {item?(
        <button
          type="button"
          data-qbank-compare-card={`search:${item.id}`}
          onClick={e=>onOpen(provider?item:idx,e.currentTarget)}
          className={`group flex w-full flex-col gap-2 rounded-2xl border p-3.5 text-left transition-all ${
            isCurrent
              ? 'border-blue-200 bg-blue-50/50 hover:border-blue-300 hover:bg-blue-50/80 dark:border-blue-900/60 dark:bg-blue-950/20 dark:hover:border-blue-700'
              : 'border-slate-200/80 bg-white hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-blue-700/70 dark:hover:bg-blue-950/20'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <span className="min-w-0 flex-1 text-sm font-semibold leading-relaxed text-slate-800 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300">
              {item.question}
            </span>
            {favoriteIds?.has(item.id)&&<Star size={15} aria-label="已收藏" className="mt-0.5 shrink-0 fill-amber-400 text-amber-500"/>}
          </div>
          {matched.length>0&&(
            <div className="flex flex-wrap gap-1.5">
              {matched.slice(0,3).map((option,i)=>(
                <span key={i} className="inline-flex max-w-full items-center rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 break-words dark:bg-blue-950/50 dark:text-blue-300">
                  匹配选项：{option}
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {isCurrent&&<span className="rounded-md bg-blue-600 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white dark:bg-blue-500">当前题</span>}
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{getQuestionTypeLabel(item.type)}</span>
              {item.category&&<span className="max-w-[14rem] truncate text-slate-500 dark:text-slate-400">{item.category}</span>}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-600 transition-transform group-hover:translate-x-0.5 dark:text-blue-400">
              {isCurrent?'查看详情 →':'对比 →'}
            </span>
          </div>
        </button>
      ):(
        <div data-qbank-compare-host={compareCardKey} aria-busy={!error} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
          <span className="min-w-0">第 {idx+1} 题 · {error?'题目读取失败：'+error:'滚动到附近时读取题目'}</span>
          {error&&<button type="button" onClick={retry} className="shrink-0 font-semibold text-blue-600 dark:text-blue-400">重试</button>}
        </div>
      )}
    </div>;
  }

  const cardContent = item ? (
    <button type="button" onClick={e=>onOpen(provider?item:idx,e.currentTarget)} className={mobile?'flex min-h-20 w-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition active:border-blue-300 dark:border-slate-800 dark:bg-slate-900':'w-full text-left p-3 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition flex flex-col gap-1 group'}>
      <div className={mobile?'flex items-start justify-between gap-2':'text-slate-800 dark:text-slate-100 font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition flex items-start justify-between gap-2'}>
        <span className={mobile?'line-clamp-3 text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-100':''}>{item.question}</span>
        {favoriteIds?.has(item.id)&&<Star size={mobile?15:14} aria-label="已收藏" className={mobile?'mt-0.5 shrink-0 fill-amber-400 text-amber-500':'shrink-0 mt-1 fill-amber-400 text-amber-500'}/>}
      </div>
      {matched.slice(0,mobile?2:Infinity).map((option,i)=><span key={i} className={mobile?'line-clamp-2 text-xs text-blue-600 dark:text-blue-400':'text-xs text-blue-600 dark:text-blue-400 break-words'}>匹配选项：{option}</span>)}
      <div className={mobile?'flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400':'flex items-center justify-between'}>
        <span className={mobile?'min-w-0 truncate':'text-xs text-slate-500 dark:text-slate-400'}>{item.category} · {getQuestionTypeLabel(item.type)}</span>
        <span className={mobile?'shrink-0 font-medium text-blue-600 dark:text-blue-400':'text-blue-600 dark:text-blue-400 text-xs font-medium opacity-0 group-hover:opacity-100 transition'}>{mobile?'查看题目 →':'查看详情 →'}</span>
      </div>
    </button>
  ) : (
    <div aria-busy={!error} className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
      <span className="min-w-0">第 {idx+1} 题 · {error?'题目读取失败：'+error:'滚动到附近时读取题目'}</span>
      {error&&<button type="button" onClick={retry} className="shrink-0 font-semibold text-blue-600 dark:text-blue-400">重试</button>}
    </div>
  );

  return <div ref={provider?hostRef:undefined} onCopy={provider?blockPrivateQuestionCopy:undefined} className={`${provider?'select-none':''} ${selectable?'flex items-start gap-2':''} ${selectable&&!selected?'opacity-55':''}`} data-qbank-result-key={resultKey}>
    {selectable&&res.id!=null&&(
      <label className="mt-3 flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1 hover:bg-slate-200/70 dark:hover:bg-slate-700/70" title={selected?'取消勾选以剔除此题':'勾选以纳入专题学习'}>
        <input
          type="checkbox"
          aria-label={`选择第 ${idx+1} 题`}
          checked={selected}
          onChange={e=>{e.stopPropagation();onToggleSelect?.(res.id);}}
          className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
      </label>
    )}
    <div className="min-w-0 flex-1">{cardContent}</div>
  </div>;
}

export function DashboardSearchPanel({
  open,
  searchSectionRef,
  searchKeyword,
  setSearchKeyword,
  searchFilters,
  setSearchFilters,
  chapterOptions,
  performSearch,
  searchResults,
  showSearchResults,
  setSearchResults,
  setShowSearchResults,
  openSearchQuestion,
  setIsSearchOpen,
  favoriteIds,
  privateBankProvider = null,
  embedded = false,
  desktopOnly = false,
  mobileOnly = false,
  searching = false,
  currentQuestionId = null,
  scrollRootRef = null,
  subjectId = null,
  onStartTopicQuiz = null,
  onStartTopicCram = null,
}) {
  const resultRef=useResultReflow(searchResults,open&&showSearchResults&&!mobileOnly);
  const [mobileFiltersOpen,setMobileFiltersOpen]=useState(false);
  const [embeddedFiltersOpen,setEmbeddedFiltersOpen]=useState(false);
  const [presetVersion,setPresetVersion]=useState(0);
  const customPresets=useMemo(()=>{
    if(embedded||!open)return [];
    void presetVersion;
    return loadCustomTopicPresets(subjectId);
  },[subjectId,embedded,open,presetVersion]);
  const [activePresetId,setActivePresetId]=useState('');
  const [activePresetName,setActivePresetName]=useState('');
  const [activePresetBuiltin,setActivePresetBuiltin]=useState(false);
  const [selectionState,setSelectionState]=useState(()=>({results:searchResults,excluded:new Set()}));
  const [showSavePreset,setShowSavePreset]=useState(false);
  const [presetNameInput,setPresetNameInput]=useState('');
  const [pendingPresetExcluded,setPendingPresetExcluded]=useState(null);
  const mobileResultsRef=useRef(null);
  const embeddedInputRef=useRef(null);

  const resultIds=useMemo(()=>searchResults.map(r=>r?.id).filter(Boolean),[searchResults]);
  const excludedIds=useMemo(()=>{
    if(selectionState.results===searchResults)return selectionState.excluded;
    if(Array.isArray(pendingPresetExcluded)&&pendingPresetExcluded.length){
      const idSet=new Set(resultIds);
      return new Set(pendingPresetExcluded.filter(id=>idSet.has(id)));
    }
    return new Set();
  },[selectionState,searchResults,resultIds,pendingPresetExcluded]);
  const selectedIds=useMemo(()=>resultIds.filter(id=>!excludedIds.has(id)),[resultIds,excludedIds]);

  if (!open) return null;

  const searchScope=searchFilters.searchScope||'all';
  const clearSearch=()=>{
    setSearchResults([]);
    setShowSearchResults(false);
    setSearchKeyword('');
    setActivePresetId('');
    setActivePresetName('');
    setActivePresetBuiltin(false);
    setPendingPresetExcluded(null);
    setSelectionState({results:[],excluded:new Set()});
    setShowSavePreset(false);
    setPresetNameInput('');
  };
  const resetFilters=()=>{
    setSearchFilters(defaultSearchFilters());
  };
  const applyPreset=(preset)=>{
    const nextScope=preset.searchScope||preset.filters?.searchScope||'all';
    const nextFilters=preset.filters
      ? {...defaultSearchFilters(),...preset.filters,searchScope:nextScope}
      : {...defaultSearchFilters(),searchScope:nextScope};
    const nextKeyword=preset.keyword||'';
    setSearchKeyword(nextKeyword);
    setSearchFilters(nextFilters);
    setActivePresetId(preset.id||'');
    setActivePresetName(preset.name||'');
    setActivePresetBuiltin(Boolean(preset.builtin));
    setPendingPresetExcluded(Array.isArray(preset.excludedIds)&&preset.excludedIds.length?preset.excludedIds:null);
    setSelectionState({results:null,excluded:new Set()});
    performSearch(nextKeyword,nextFilters);
    setMobileFiltersOpen(false);
  };
  const handleSavePreset=(event)=>{
    event?.preventDefault();
    const name=presetNameInput.trim();
    if(!name||!subjectId)return;
    const saved=saveCustomTopicPreset(subjectId,{
      name,
      keyword:searchKeyword,
      searchScope,
      filters:searchFilters,
      excludedIds:[...excludedIds],
    });
    const matched=saved.find(item=>item.name===name);
    setPresetVersion(v=>v+1);
    setActivePresetId(matched?.id||'');
    setActivePresetName(name);
    setActivePresetBuiltin(false);
    setPresetNameInput('');
    setShowSavePreset(false);
  };
  const handleDeletePreset=(presetId)=>{
    if(!subjectId)return;
    deleteCustomTopicPreset(subjectId,presetId);
    if(activePresetId===presetId){
      setActivePresetId('');
      setActivePresetName('');
      setActivePresetBuiltin(false);
    }
    setPresetVersion(v=>v+1);
  };
  const toggleSelectId=(id)=>{
    setPendingPresetExcluded(null);
    setSelectionState(()=>{
      const next=new Set(excludedIds);
      if(next.has(id))next.delete(id);
      else next.add(id);
      return {results:searchResults,excluded:next};
    });
  };
  const selectAll=()=>{
    setPendingPresetExcluded(null);
    setSelectionState({results:searchResults,excluded:new Set()});
  };
  const invertSelection=()=>{
    setPendingPresetExcluded(null);
    const next=new Set();
    for(const id of resultIds)if(!excludedIds.has(id))next.add(id);
    setSelectionState({results:searchResults,excluded:next});
  };
  const canStartTopic=Boolean((onStartTopicQuiz||onStartTopicCram)&&selectedIds.length>0);
  const renderPresetBar=(compact=false)=>(
    <div className={`flex flex-wrap items-center gap-1.5 ${compact?'mt-2':'mt-3'}`}>
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 dark:text-slate-500">
        <Tag size={12} aria-hidden="true"/>预设
      </span>
      {BUILTIN_TOPIC_PRESETS.map(preset=>(
        <button
          key={preset.id}
          type="button"
          onClick={()=>applyPreset(preset)}
          className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
            activePresetId===preset.id
              ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-600 dark:bg-blue-950/60 dark:text-blue-300'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300'
          }`}
          title={`关键词：${preset.keyword}`}
        >
          {preset.name}
        </button>
      ))}
      {customPresets.map(preset=>(
        <span key={preset.id} className={`inline-flex items-center rounded-full border text-xs font-medium transition ${
          activePresetId===preset.id
            ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'border-indigo-200/80 bg-indigo-50/40 text-indigo-700 hover:border-indigo-300 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-300'
        }`}>
          <button
            type="button"
            onClick={()=>applyPreset(preset)}
            className="py-1 pl-2.5 pr-1"
            title={`关键词：${preset.keyword}${preset.excludedIds?.length?` · 已剔除 ${preset.excludedIds.length} 题`:''}`}
          >
            {preset.name}
          </button>
          <button
            type="button"
            aria-label={`删除预设 ${preset.name}`}
            onClick={e=>{e.stopPropagation();handleDeletePreset(preset.id);}}
            className="pr-2 pl-0.5 py-1 text-indigo-400 hover:text-red-500"
          >
            <X size={11} aria-hidden="true"/>
          </button>
        </span>
      ))}
    </div>
  );
  const renderTopicActionBar=(compact=false)=>(
    <div className={`${compact?'space-y-2 rounded-xl border border-blue-100 bg-blue-50/60 p-2.5 dark:border-blue-900/50 dark:bg-blue-950/20':'mt-3 space-y-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/20'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            已选 <strong className="tabular-nums text-blue-700 dark:text-blue-300">{selectedIds.length}</strong> / <span className="tabular-nums">{resultIds.length}</span> 题
          </span>
          <button type="button" onClick={selectAll} className="font-medium text-blue-600 hover:underline dark:text-blue-400">全选</button>
          <button type="button" onClick={invertSelection} className="font-medium text-slate-600 hover:underline dark:text-slate-300">反选</button>
        </div>
        {subjectId&&(
          <button
            type="button"
            onClick={()=>{
              setShowSavePreset(v=>{
                const next=!v;
                if(next){
                  const suggested=activePresetName
                    ? (activePresetBuiltin?`${activePresetName}（自定义）`:activePresetName)
                    : searchKeyword.trim().slice(0,12);
                  setPresetNameInput(suggested);
                }else{
                  setPresetNameInput('');
                }
                return next;
              });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            <BookmarkPlus size={13} aria-hidden="true"/>保存为预设
          </button>
        )}
      </div>
      {showSavePreset&&(
        <form onSubmit={handleSavePreset} className="flex items-center gap-2">
          <input
            type="text"
            aria-label="预设名称"
            value={presetNameInput}
            onChange={e=>setPresetNameInput(e.target.value)}
            placeholder="输入专题预设名称，如：习概会议搭配"
            maxLength={32}
            className="min-w-0 flex-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-100"
          />
          <button type="submit" disabled={!presetNameInput.trim()} className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">保存</button>
          <button type="button" onClick={()=>{setShowSavePreset(false);setPresetNameInput('');}} className="shrink-0 rounded-lg px-2 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400">取消</button>
        </form>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {onStartTopicQuiz&&(
          <>
            <button
              type="button"
              disabled={!canStartTopic}
              onClick={()=>onStartTopicQuiz(selectedIds,{mode:'quiz',shuffle:true})}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play size={13} aria-hidden="true"/>一键刷题
            </button>
            <button
              type="button"
              disabled={!canStartTopic}
              onClick={()=>onStartTopicQuiz(selectedIds,{mode:'memorize',shuffle:false})}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
            >
              <BookOpen size={13} aria-hidden="true"/>背题模式
            </button>
          </>
        )}
        {onStartTopicCram&&(
          <button
            type="button"
            disabled={!canStartTopic}
            onClick={()=>onStartTopicCram(selectedIds,activePresetName||'关键词专题')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Zap size={13} aria-hidden="true"/>突击记忆
          </button>
        )}
      </div>
    </div>
  );
  const selectedChapter=chapterOptions.find(item=>Number(item.id)===Number(searchFilters.lectureId));
  const activeFilterLabels=[
    selectedChapter?.name,
    searchFilters.type!=='all'?getQuestionTypeLabel(searchFilters.type):null,
    searchScope!=='all'?SEARCH_SCOPE_OPTIONS.find(o=>o.value===searchScope)?.label:null,
    !(searchFilters.includeAnswered&&searchFilters.includeUnanswered)
      ?(searchFilters.includeAnswered?'已作答':searchFilters.includeUnanswered?'未作答':'排除全部作答状态')
      :null,
    searchFilters.onlyFavorites?'仅收藏':null,
  ].filter(Boolean);
  const runManualSearch=()=>{
    setPendingPresetExcluded(null);
    setSelectionState({results:null,excluded:new Set()});
    performSearch();
  };
  const updateManualFilter=(patch)=>{
    setPendingPresetExcluded(null);
    setActivePresetId('');
    setActivePresetName('');
    setActivePresetBuiltin(false);
    setSearchFilters({...searchFilters,...patch});
  };
  const runMobileSearch=(event)=>{
    event.preventDefault();
    event.currentTarget.querySelector('input')?.blur();
    runManualSearch();
    setMobileFiltersOpen(false);
  };

  if (embedded) {
    return (
      <section aria-label="题库搜索" className="space-y-3">
        <form
          onSubmit={e => {
            e.preventDefault();
            performSearch();
          }}
          className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
        >
          <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              ref={embeddedInputRef}
              aria-label="搜索关键词"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent?.isComposing) {
                  e.preventDefault();
                  performSearch();
                }
              }}
              placeholder="搜索题干 / 选项 / 解析关键词（可直接查看仅收藏）"
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
            />
            {searchKeyword && (
              <button
                type="button"
                aria-label="清空关键词"
                onClick={() => {
                  setSearchKeyword('');
                  embeddedInputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button
              type="button"
              aria-expanded={embeddedFiltersOpen}
              onClick={() => setEmbeddedFiltersOpen(value => !value)}
              className={buttonClasses('secondary', 'md', 'flex-1 sm:flex-initial h-11 min-h-11 px-3')}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>筛选</span>
              {activeFilterLabels.length > 0 && (
                <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[0.6875rem] font-bold leading-none text-white dark:bg-blue-500">
                  {activeFilterLabels.length}
                </span>
              )}
              <ChevronDown size={14} aria-hidden="true" className={`text-slate-400 transition-transform ${embeddedFiltersOpen ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="submit"
              disabled={searching}
              className={buttonClasses('primary', 'md', 'flex-1 sm:flex-initial h-11 min-h-11 px-4')}
            >
              {searching ? <Loader2 size={15} aria-hidden="true" className="animate-spin" /> : <Search size={15} aria-hidden="true" />}
              <span>搜索</span>
            </button>
          </div>
        </form>

        {!embeddedFiltersOpen && activeFilterLabels.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-400 dark:text-slate-500">已选筛选：</span>
            {activeFilterLabels.map((label, idx) => (
              <span key={idx} className="rounded-lg bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                {label}
              </span>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw size={12} aria-hidden="true" />
              重置筛选
            </button>
          </div>
        )}

        {embeddedFiltersOpen && (
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="min-w-0 block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">章节</span>
                <select
                  aria-label="搜索章节"
                  value={searchFilters.lectureId}
                  onChange={(e) => setSearchFilters({ ...searchFilters, lectureId: Number(e.target.value) })}
                  className={`${SELECT_CLASS} h-10 bg-white text-sm dark:bg-slate-900`}
                >
                  <option value={0}>全部章节</option>
                  {chapterOptions.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </label>
              <label className="min-w-0 block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">题型</span>
                <select
                  aria-label="搜索题型"
                  value={searchFilters.type}
                  onChange={(e) => setSearchFilters({ ...searchFilters, type: e.target.value })}
                  className={`${SELECT_CLASS} h-10 bg-white text-sm dark:bg-slate-900`}
                >
                  <option value="all">全部题型</option>
                  <option value="single">单选</option>
                  <option value="multiple">多选</option>
                  <option value="judgment">判断</option>
                  <option value="fill">填空</option>
                  <option value="big">简答</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={searchFilters.includeAnswered} onChange={(e) => setSearchFilters({ ...searchFilters, includeAnswered: e.target.checked })} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  已作答
                </label>
                <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={searchFilters.includeUnanswered} onChange={(e) => setSearchFilters({ ...searchFilters, includeUnanswered: e.target.checked })} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                  未作答
                </label>
                <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
                  <input type="checkbox" checked={!!searchFilters.onlyFavorites} onChange={(e) => setSearchFilters({ ...searchFilters, onlyFavorites: e.target.checked })} className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500" />
                  仅收藏
                </label>
              </div>
              {activeFilterLabels.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  重置筛选
                </button>
              )}
            </div>
          </div>
        )}

        {searching ? (
          <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
            <Loader2 size={16} aria-hidden="true" className="animate-spin text-blue-600 dark:text-blue-400" />
            <span>正在搜索题库...</span>
          </div>
        ) : showSearchResults ? (
          searchResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center dark:border-slate-800 dark:bg-slate-900/40">
              <Search size={22} aria-hidden="true" className="mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">没有找到匹配题目</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">试试更换关键词，或调整筛选条件</p>
              <div className="mt-3 flex items-center gap-2">
                {activeFilterLabels.length > 0 && (
                  <button type="button" onClick={resetFilters} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    重置筛选
                  </button>
                )}
                <button type="button" onClick={clearSearch} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30">
                  清空搜索
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>找到 <strong className="font-bold text-slate-800 dark:text-slate-100">{searchResults.length}</strong> 道题目 · 点击任意题目并排对比</span>
                <button type="button" onClick={clearSearch} className="shrink-0 font-semibold text-blue-600 hover:underline dark:text-blue-400">
                  清空搜索
                </button>
              </div>
              <div ref={resultRef} className="relative space-y-2">
                {searchResults.map((res, idx) => (
                  <SearchResultItem
                    key={res.id ?? idx}
                    res={res}
                    idx={idx}
                    provider={privateBankProvider}
                    scrollRef={scrollRootRef || resultRef}
                    searchKeyword={searchKeyword}
                    favoriteIds={favoriteIds}
                    onOpen={openSearchQuestion}
                    embedded
                    currentQuestionId={currentQuestionId}
                  />
                ))}
              </div>
            </div>
          )
        ) : null}
      </section>
    );
  }

  return (
    <>
      {/* 桌面端保留原有布局；手机端改用独立全屏搜索层。 */}
      <section id={mobileOnly ? undefined : "search-panel"} ref={mobileOnly ? undefined : searchSectionRef} className={`${mobileOnly ? 'hidden' : 'hidden md:block'} mb-6 md:mb-8 rounded-2xl border border-blue-100 dark:border-blue-900/30 bg-white dark:bg-slate-900 shadow-sm p-4 md:p-6 animate-enter`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold"><Search size={18} className="text-blue-600" /><span>题目搜索</span></div>
          <button type="button" onClick={() => setIsSearchOpen(false)} className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">收起</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 md:gap-4">
          <div className="md:col-span-2"><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">关键词</label><input aria-label="搜索关键词" value={searchKeyword} onChange={(e) => { setSearchKeyword(e.target.value); setActivePresetId(''); setActivePresetName(''); setActivePresetBuiltin(false); setPendingPresetExcluded(null); }} onKeyDown={e => { if(e.key === "Enter" && !e.nativeEvent?.isComposing){ e.preventDefault(); runManualSearch(); } }} placeholder="支持空格分隔多关键词，如：全会 会议 人大" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500" /></div>
          <div><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">搜题范围</label><select aria-label="搜题范围" value={searchScope} onChange={(e) => updateManualFilter({ searchScope: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500">{SEARCH_SCOPE_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></div>
          <div><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">章节</label><select aria-label="搜索章节" value={searchFilters.lectureId} onChange={(e) => updateManualFilter({ lectureId: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500"><option value={0}>全部章节</option>{chapterOptions.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
          <div><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">题型</label><select aria-label="搜索题型" value={searchFilters.type} onChange={(e) => updateManualFilter({ type: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500"><option value="all">全部</option><option value="single">单选</option><option value="multiple">多选</option><option value="judgment">判断</option><option value="fill">填空</option><option value="big">简答</option></select></div>
        </div>
        {renderPresetBar(false)}
        <div className="flex flex-wrap gap-3 items-center mt-3 md:mt-4">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><input type="checkbox" checked={searchFilters.includeAnswered} onChange={(e) => updateManualFilter({ includeAnswered: e.target.checked })} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />已作答</label>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><input type="checkbox" checked={searchFilters.includeUnanswered} onChange={(e) => updateManualFilter({ includeUnanswered: e.target.checked })} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />未作答</label>
          <label className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 font-medium"><input type="checkbox" checked={!!searchFilters.onlyFavorites} onChange={(e) => updateManualFilter({ onlyFavorites: e.target.checked })} className="rounded border-slate-300 text-amber-500 focus:ring-amber-500" />仅收藏</label>
          <div className="ml-auto flex gap-2"><button type="button" onClick={runManualSearch} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2"><Search size={16} /> 搜索</button><button type="button" onClick={clearSearch} className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700">清空</button></div>
        </div>
        {showSearchResults && searchResults.length > 0 && renderTopicActionBar(false)}
        {showSearchResults && <div ref={resultRef} className="relative mt-4 space-y-2 max-h-80 overflow-y-auto">{searchResults.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">暂无结果</p> : searchResults.map((res,idx)=><SearchResultItem key={res.id??idx} res={res} idx={idx} provider={privateBankProvider} scrollRef={resultRef} searchKeyword={searchKeyword} favoriteIds={favoriteIds} onOpen={openSearchQuestion} selectable selected={!excludedIds.has(res.id)} onToggleSelect={toggleSelectId}/>)}</div>}
      </section>

      {!embedded && !desktopOnly && <section
        id="search-panel-mobile"
        role="dialog"
        aria-modal="true"
        aria-label="题目搜索"
        data-qbank-mobile-search
        className={embedded ? 'hidden' : 'fixed inset-0 z-40 md:hidden flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 p-3 animate-enter'}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"><Search size={19}/></div>
            <div className="min-w-0">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">题目搜索</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">搜索题干、选项和解析</p>
            </div>
          </div>
          <button type="button" aria-label="关闭搜索" onClick={()=>{setMobileFiltersOpen(false);setIsSearchOpen(false);}} className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"><X size={19}/></button>
        </div>

        <form onSubmit={runMobileSearch} className="mt-3 flex shrink-0 gap-2">
          <input
            type="search"
            aria-label="搜索关键词"
            value={searchKeyword}
            onChange={e=>{setSearchKeyword(e.target.value);setActivePresetId('');setActivePresetName('');setActivePresetBuiltin(false);setPendingPresetExcluded(null);}}
            placeholder="空格分隔多关键词，如：全会 会议 人大"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950"
          />
          <button type="submit" className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm active:bg-blue-700"><Search size={16}/>搜索</button>
        </form>
        {renderPresetBar(true)}

        <div className="mt-2 shrink-0">
          <button
            type="button"
            aria-expanded={mobileFiltersOpen}
            onClick={()=>setMobileFiltersOpen(value=>!value)}
            className="flex min-h-10 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left dark:border-slate-800 dark:bg-slate-900"
          >
            <SlidersHorizontal size={16} className="shrink-0 text-slate-500"/>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">筛选条件</span>
            {activeFilterLabels.length>0&&<span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{activeFilterLabels.length} 项</span>}
            <span className="min-w-0 flex-1 truncate text-right text-xs text-slate-500 dark:text-slate-400">{activeFilterLabels.join(' · ')||'全部题目'}</span>
            <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${mobileFiltersOpen?'rotate-180':''}`}/>
          </button>
        </div>

        {mobileFiltersOpen&&(
          <div className="mt-2 shrink-0 space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <label className="block min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400">搜题范围
              <select aria-label="搜题范围" value={searchScope} onChange={e=>updateManualFilter({searchScope:e.target.value})} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                {SEARCH_SCOPE_OPTIONS.map(opt=><option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400">章节
                <select aria-label="搜索章节" value={searchFilters.lectureId} onChange={e=>updateManualFilter({lectureId:Number(e.target.value)})} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <option value={0}>全部章节</option>
                  {chapterOptions.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className="min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400">题型
                <select aria-label="搜索题型" value={searchFilters.type} onChange={e=>updateManualFilter({type:e.target.value})} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <option value="all">全部题型</option>
                  <option value="single">单选</option>
                  <option value="multiple">多选</option>
                  <option value="judgment">判断</option>
                  <option value="fill">填空</option>
                  <option value="big">简答</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <label className="flex min-h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={searchFilters.includeAnswered} onChange={e=>updateManualFilter({includeAnswered:e.target.checked})} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>已作答</label>
              <label className="flex min-h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={searchFilters.includeUnanswered} onChange={e=>updateManualFilter({includeUnanswered:e.target.checked})} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>未作答</label>
              <label className="flex min-h-8 items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400"><input type="checkbox" checked={!!searchFilters.onlyFavorites} onChange={e=>updateManualFilter({onlyFavorites:e.target.checked})} className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"/>仅收藏</label>
            </div>
          </div>
        )}

        <div ref={mobileResultsRef} className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4" aria-label="搜索结果" aria-live="polite">
          {showSearchResults ? (
            searchResults.length===0 ? (
              <div className="flex h-full min-h-40 flex-col items-center justify-center px-5 text-center">
                <Search size={28} className="mb-2 text-slate-300 dark:text-slate-700"/>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">没有找到匹配题目</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">试试更换关键词，或减少筛选条件</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="sticky top-0 z-10 flex items-center justify-between bg-slate-50/95 py-2 text-xs text-slate-500 backdrop-blur dark:bg-slate-950/95 dark:text-slate-400">
                  <span>找到 <strong className="text-slate-800 dark:text-slate-100">{searchResults.length}</strong> 道题目</span>
                  <button type="button" onClick={clearSearch} className="font-semibold text-blue-600 dark:text-blue-400">清空搜索</button>
                </div>
                {renderTopicActionBar(true)}
                {searchResults.map((res,idx)=><SearchResultItem key={res.id??idx} res={res} idx={idx} provider={privateBankProvider} scrollRef={mobileResultsRef} searchKeyword={searchKeyword} favoriteIds={favoriteIds} onOpen={openSearchQuestion} mobile selectable selected={!excludedIds.has(res.id)} onToggleSelect={toggleSelectId}/>)}
              </div>
            )
          ) : (
            <div className="flex h-full min-h-40 flex-col items-center justify-center px-6 text-center">
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500 dark:bg-blue-950/50 dark:text-blue-400"><Search size={25}/></div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">输入关键词，快速定位题目</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">展开筛选条件可缩小搜索范围，也可以直接查找收藏题目</p>
            </div>
          )}
        </div>
      </section>}
    </>
  );
}
