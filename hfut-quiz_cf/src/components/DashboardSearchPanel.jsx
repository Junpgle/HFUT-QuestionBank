import {useRef,useState} from 'react';
import {useLazyPrivateQuestion} from '../utils/useLazyPrivateQuestion.js';
import {blockPrivateQuestionCopy} from '../utils/privateQuestionCopy.js';
import {useResultReflow} from '../utils/studyMotion';
import { Search, Star, X, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { getQuestionTypeLabel } from '../utils/questionType';
import { matchingOptions } from '../utils/questionSearch';

function SearchResultItem({res,idx,provider,scrollRef,searchKeyword,favoriteIds,onOpen,mobile=false}){
  const {hostRef,question,error,retry}=useLazyPrivateQuestion(provider,provider?res.id:null,scrollRef,'240px 0px');
  const item=provider?question:res;
  const resultKey=String(res.id??idx);
  return <div ref={provider?hostRef:undefined} onCopy={provider?blockPrivateQuestionCopy:undefined} className={provider?'select-none':''} data-qbank-result-key={resultKey}>
    {item?(
      <button type="button" onClick={()=>onOpen(provider?item:idx)} className={mobile?'flex min-h-20 w-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition active:border-blue-300 dark:border-slate-800 dark:bg-slate-900':'w-full text-left p-3 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition flex flex-col gap-1 group'}>
        <div className={mobile?'flex items-start justify-between gap-2':'text-slate-800 dark:text-slate-100 font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition flex items-start justify-between gap-2'}>
          <span className={mobile?'line-clamp-3 text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-100':''}>{item.question}</span>
          {favoriteIds?.has(item.id)&&<Star size={mobile?15:14} aria-label="已收藏" className={mobile?'mt-0.5 shrink-0 fill-amber-400 text-amber-500':'shrink-0 mt-1 fill-amber-400 text-amber-500'}/>}
        </div>
        {matchingOptions(item,searchKeyword).slice(0,mobile?2:Infinity).map((option,i)=><span key={i} className={mobile?'line-clamp-2 text-xs text-blue-600 dark:text-blue-400':'text-xs text-blue-600 dark:text-blue-400 break-words'}>匹配选项：{option}</span>)}
        <div className={mobile?'flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400':'flex items-center justify-between'}>
          <span className={mobile?'min-w-0 truncate':'text-[12px] text-slate-500 dark:text-slate-400'}>{item.category} · {getQuestionTypeLabel(item.type)}</span>
          <span className={mobile?'shrink-0 font-medium text-blue-600 dark:text-blue-400':'text-blue-600 dark:text-blue-400 text-xs font-medium opacity-0 group-hover:opacity-100 transition'}>{mobile?'查看题目 →':'查看详情 →'}</span>
        </div>
      </button>
    ):(
      <div aria-busy={!error} className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
        <span className="min-w-0">第 {idx+1} 题 · {error?'题目读取失败：'+error:'滚动到附近时读取题目'}</span>
        {error&&<button type="button" onClick={retry} className="shrink-0 font-semibold text-blue-600 dark:text-blue-400">重试</button>}
      </div>
    )}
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
}) {
  const resultRef=useResultReflow(searchResults,open&&showSearchResults&&!mobileOnly);
  const [mobileFiltersOpen,setMobileFiltersOpen]=useState(false);
  const mobileResultsRef=useRef(null);
  if (!open) return null;

  const clearSearch=()=>{
    setSearchResults([]);
    setShowSearchResults(false);
    setSearchKeyword('');
  };
  const selectedChapter=chapterOptions.find(item=>Number(item.id)===Number(searchFilters.lectureId));
  const activeFilterLabels=[
    selectedChapter?.name,
    searchFilters.type!=='all'?getQuestionTypeLabel(searchFilters.type):null,
    !(searchFilters.includeAnswered&&searchFilters.includeUnanswered)
      ?(searchFilters.includeAnswered?'已作答':searchFilters.includeUnanswered?'未作答':'排除全部作答状态')
      :null,
    searchFilters.onlyFavorites?'仅收藏':null,
  ].filter(Boolean);
  const runMobileSearch=(event)=>{
    event.preventDefault();
    event.currentTarget.querySelector('input')?.blur();
    performSearch();
    setMobileFiltersOpen(false);
  };

  return (
    <>
      {/* 桌面端保留原有布局；手机端改用独立全屏搜索层。 */}
      <section id={embedded || mobileOnly ? undefined : "search-panel"} ref={mobileOnly ? undefined : searchSectionRef} className={`${embedded ? 'block' : mobileOnly ? 'hidden' : 'hidden md:block'} mb-6 md:mb-8 rounded-2xl border border-blue-100 dark:border-blue-900/30 bg-white dark:bg-slate-900 shadow-sm p-4 md:p-6 animate-enter`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold"><Search size={18} className="text-blue-600" /><span>题目搜索</span></div>
          {!embedded && <button type="button" onClick={() => setIsSearchOpen(false)} className="px-3 py-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">收起</button>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-4">
          <div className="md:col-span-2"><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">关键词</label><input aria-label="搜索关键词" value={searchKeyword} onChange={(e) => setSearchKeyword(e.target.value)} onKeyDown={e => { if(e.key === "Enter" && !e.nativeEvent?.isComposing){ e.preventDefault(); performSearch(); } }} placeholder="题干 / 选项 / 解析" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500" /></div>
          <div><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">章节</label><select aria-label="搜索章节" value={searchFilters.lectureId} onChange={(e) => setSearchFilters({ ...searchFilters, lectureId: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500"><option value={0}>全部章节</option>{chapterOptions.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
          <div><label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 block ml-1">题型</label><select aria-label="搜索题型" value={searchFilters.type} onChange={(e) => setSearchFilters({ ...searchFilters, type: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-blue-500"><option value="all">全部</option><option value="single">单选</option><option value="multiple">多选</option><option value="judgment">判断</option><option value="fill">填空</option><option value="big">简答</option></select></div>
        </div>
        <div className="flex flex-wrap gap-3 items-center mt-3 md:mt-4">
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><input type="checkbox" checked={searchFilters.includeAnswered} onChange={(e) => setSearchFilters({ ...searchFilters, includeAnswered: e.target.checked })} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />已作答</label>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><input type="checkbox" checked={searchFilters.includeUnanswered} onChange={(e) => setSearchFilters({ ...searchFilters, includeUnanswered: e.target.checked })} className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />未作答</label>
          <label className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400 font-medium"><input type="checkbox" checked={!!searchFilters.onlyFavorites} onChange={(e) => setSearchFilters({ ...searchFilters, onlyFavorites: e.target.checked })} className="rounded border-slate-300 text-amber-500 focus:ring-amber-500" />仅收藏</label>
          <div className="ml-auto flex gap-2"><button type="button" onClick={() => performSearch()} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2"><Search size={16} /> 搜索</button><button type="button" onClick={clearSearch} className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700">清空</button></div>
        </div>
        {showSearchResults && <div ref={resultRef} className="relative mt-4 space-y-2 max-h-80 overflow-y-auto">{searchResults.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">暂无结果</p> : searchResults.map((res,idx)=><SearchResultItem key={res.id??idx} res={res} idx={idx} provider={privateBankProvider} scrollRef={resultRef} searchKeyword={searchKeyword} favoriteIds={favoriteIds} onOpen={openSearchQuestion}/>)}</div>}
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
            onChange={e=>setSearchKeyword(e.target.value)}
            placeholder="输入题干 / 选项 / 解析关键词"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950"
          />
          <button type="submit" className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm active:bg-blue-700"><Search size={16}/>搜索</button>
        </form>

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
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400">章节
                <select aria-label="搜索章节" value={searchFilters.lectureId} onChange={e=>setSearchFilters({...searchFilters,lectureId:Number(e.target.value)})} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <option value={0}>全部章节</option>
                  {chapterOptions.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className="min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400">题型
                <select aria-label="搜索题型" value={searchFilters.type} onChange={e=>setSearchFilters({...searchFilters,type:e.target.value})} className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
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
              <label className="flex min-h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={searchFilters.includeAnswered} onChange={e=>setSearchFilters({...searchFilters,includeAnswered:e.target.checked})} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>已作答</label>
              <label className="flex min-h-8 items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={searchFilters.includeUnanswered} onChange={e=>setSearchFilters({...searchFilters,includeUnanswered:e.target.checked})} className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"/>未作答</label>
              <label className="flex min-h-8 items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400"><input type="checkbox" checked={!!searchFilters.onlyFavorites} onChange={e=>setSearchFilters({...searchFilters,onlyFavorites:e.target.checked})} className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"/>仅收藏</label>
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
                {searchResults.map((res,idx)=><SearchResultItem key={res.id??idx} res={res} idx={idx} provider={privateBankProvider} scrollRef={mobileResultsRef} searchKeyword={searchKeyword} favoriteIds={favoriteIds} onOpen={openSearchQuestion} mobile/>)}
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
