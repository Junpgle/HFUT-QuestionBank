import {useState} from 'react';
import {Clock} from 'lucide-react';
import {useStudyTimeSummary,useStudyTimeSync} from '../utils/studyTime';
import {formatStudyTime,localDateKey,recentDays,MODE_LABELS} from '../utils/studyTimeIntervals.js';
import {useAnimeBarReveal} from '../utils/animeMotion.js';

export function StudyTimeReport({user,subjects}){
  const {days,total}=useStudyTimeSummary(user),status=useStudyTimeSync(user,{history:true});
  const [range,setRange]=useState(7),[selected,setSelected]=useState(null);
  const today=localDateKey(),keys=recentDays(range),day=keys.includes(selected)?selected:today;
  const entry=days[day]||{total:0,modes:{},subjects:{}};
  const max=Math.max(60,...keys.map(k=>days[k]?.total||0));
  const period=keys.reduce((sum,k)=>sum+(days[k]?.total||0),0);
  const barChartRef=useAnimeBarReveal([range,keys.length],{selector:'[data-anime-bar-y]',axis:'y',duration:560,staggerMs:range===30?14:38,maxItems:32,ease:'outBack(1.15)'});
  const subjectBarsRef=useAnimeBarReveal([day,entry.total],{selector:'[data-anime-bar-x]',axis:'x',duration:520,staggerMs:40,maxItems:24,ease:'outBack(1.12)'});
  const name=id=>subjects.find(s=>s.id===id)?.shortName||subjects.find(s=>s.id===id)?.name||'已移除题库';
  return <section className="rounded-card border border-slate-200 bg-white p-4 sm:p-6 space-y-4 shadow-sm dark:bg-slate-900 dark:border-slate-800">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <h2 className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100"><Clock size={19} className="text-blue-600 dark:text-blue-400"/>学习时长</h2>
      <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800" aria-label="统计范围">
        {[7,30].map(n=><button key={n} type="button" aria-pressed={range===n} onClick={()=>{setRange(n);setSelected(null);}} className={'rounded-md px-3 py-1.5 text-xs font-semibold '+(range===n?'bg-white text-blue-600 shadow-sm dark:bg-slate-950 dark:text-blue-400':'text-slate-500 dark:text-slate-400')}>近{n}天</button>)}
      </div>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {[[ '今日学习',days[today]?.total||0],['近'+range+'天',period],['累计学习',total]].map(([label,n])=><div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><div className="text-xs text-slate-500 dark:text-slate-400">{label}</div><div className="mt-1 font-bold text-sm sm:text-base tabular-nums text-slate-800 dark:text-slate-100">{formatStudyTime(n)}</div></div>)}
    </div>
    <div ref={barChartRef} className="overflow-x-auto pb-1">
      <div className="flex items-end gap-1.5 h-32" style={{minWidth:range===30?620:0}}>
        {keys.map((k,i)=>{const n=days[k]?.total||0;return <button key={k} type="button" aria-pressed={day===k} aria-label={k+' '+formatStudyTime(n)} title={k+' '+formatStudyTime(n)} onClick={()=>setSelected(k)} className="flex flex-1 min-w-0 h-full flex-col items-center justify-end gap-1">
          <span className="relative flex-1 w-full flex items-end justify-center"><span data-anime-bar-y className={'block w-full max-w-8 rounded-t-md transition-colors '+(day===k?'bg-blue-600 dark:bg-blue-500':'bg-blue-200 dark:bg-blue-900')} style={{height:Math.max(2,n/max*100)+'%'}}/></span>
          <span className="h-4 text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">{k===today?'今':range===7||i%5===0?k.slice(5).replace('-','/'):''}</span>
        </button>;})}
      </div>
    </div>
    <div ref={subjectBarsRef} className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
      <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{day===today?'今日':day} · 学习明细</h3><span className="text-sm font-bold text-blue-600 dark:text-blue-400">{formatStudyTime(entry.total)}</span></div>
      {entry.total>0?<><div className="flex flex-wrap gap-2">{Object.entries(MODE_LABELS).filter(([mode])=>entry.modes[mode]).map(([mode,label])=><span key={mode} className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{label} · {formatStudyTime(entry.modes[mode])}</span>)}</div>
      <div className="space-y-2">{Object.entries(entry.subjects).sort((a,b)=>b[1]-a[1]).map(([id,seconds])=><div key={id} className="space-y-1"><div className="flex justify-between gap-3 text-xs text-slate-600 dark:text-slate-300"><span className="min-w-0 break-words">{name(id)}</span><span className="shrink-0 tabular-nums">{formatStudyTime(seconds)}</span></div><div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800"><div data-anime-bar-x className="h-full rounded-full bg-blue-500" style={{width:seconds/entry.total*100+'%'}}/></div></div>)}</div></>:<p className="text-sm text-slate-400 dark:text-slate-500">当天暂无学习时长记录。</p>}
    </div>
    <p className="text-xs leading-relaxed text-slate-400 dark:text-slate-500">仅记录功能上线后的有效学习时间，前台阅读与答题计时，后台或连续 5 分钟无操作暂停。{user?.privacy?.cloudSync?'已启用云同步；自定义题库仅保存在本地。':'当前设备本地记录。'}</p>
    {status&&<p role="status" className="text-xs text-amber-600 dark:text-amber-400">{status}</p>}
  </section>;
}
