import {useEffect,useMemo,useState} from 'react';
import {memoryLevel,recallProbability,dayStart,localDay,DAY} from '../learning/scheduler';
import {runSharedElementTransition} from '../utils/studyMotion.js';
import {formatDisplayQuestionId} from '../utils/questionId.js';
import {useAnimeBarReveal,useAnimeStaggerEntrance} from '../utils/animeMotion.js';
const labels={new:'未学习',weak:'待巩固 / 薄弱',learning:'巩固中',stable:'记忆稳定',long:'长期记忆'};
const colors={new:'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200',weak:'bg-rose-600 text-white',learning:'bg-amber-400 text-slate-950',stable:'bg-emerald-500 text-slate-950',long:'bg-emerald-800 text-white'};
export default function MemoryReport({ids,cards,activity,bank,now,exam,onPractice,getQuestion}){
  const [filter,setFilter]=useState('all'),[selected,setSelected]=useState(null),[page,setPage]=useState(0);
  const [detailState,setDetailState]=useState({id:null,question:null,error:''});
  useEffect(()=>{
    if(!selected||!getQuestion)return undefined;
    let active=true;
    getQuestion(selected).then(question=>{
      if(active)setDetailState({id:selected,question:question||null,error:question?'':'未能读取该题详情，请重试'});
    }).catch(err=>{
      if(active)setDetailState({id:selected,question:null,error:err?.message||'从私密题库读取题目失败，请重试'});
    });
    return ()=>{active=false;};
  },[selected,getQuestion]);
  const entries=useMemo(()=>ids.map((id,i)=>({id,i,level:memoryLevel(cards[id],now),category:bank.get(id)?.category||'未分类'})),[ids,cards,bank,now]);
  const groups=Object.fromEntries(Object.keys(labels).map(k=>[k,entries.filter(e=>e.level===k).length]));
  const visible=entries.filter(e=>filter==='all'||e.level===filter);
  const currentPage=Math.min(page,Math.max(0,Math.ceil(visible.length/120)-1));
  const detail=selected?(getQuestion?(detailState.id===selected?detailState.question:null):bank.get(selected)):null;
  const detailError=selected&&getQuestion&&detailState.id===selected?detailState.error:'';
  const card=selected&&cards[selected];
  const expired=dayStart(exam)+DAY<=now;
  const estimated=ids.reduce((n,id)=>n+(recallProbability(cards[id],dayStart(exam)+DAY/2)||0),0)/Math.max(1,ids.length);
  const cross=Object.values(activity).reduce((a,r)=>[a[0]+r.crossSuccess,a[1]+r.crossDay],[0,0]);
  const chapters=Object.entries(entries.reduce((a,e)=>{const row=a[e.category]??={total:0,stable:0};row.total++;if(e.level==='stable'||e.level==='long')row.stable++;return a;},Object.create(null)));
  const kpiRef=useAnimeStaggerEntrance([],{selector:'[data-anime-kpi]',y:18,scale:0.95,staggerMs:60,maxItems:6});
  const daysRef=useAnimeStaggerEntrance([],{selector:'[data-anime-day]',y:16,scale:0.94,staggerMs:40,maxItems:7});
  const chapterBarsRef=useAnimeBarReveal([chapters.length],{selector:'[data-anime-bar-x]',axis:'x',duration:580,staggerMs:36,maxItems:32,ease:'outBack(1.12)'});
  return <section className="rounded-card border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-6">
    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">记忆分析</h2>
    <div ref={kpiRef} className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      <div data-anime-kpi className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-4"><p className="text-sm text-slate-500 dark:text-slate-400">全题库长期记忆</p><b className="mt-1 block text-2xl tabular-nums">{groups.long}/{ids.length}</b></div>
      <div data-anime-kpi className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-4"><p className="text-sm text-slate-500 dark:text-slate-400">跨天回忆成功率</p><b className="mt-1 block text-2xl tabular-nums">{cross[1]?Math.round(100*cross[0]/cross[1])+'%':'—'}</b></div>
      <div data-anime-kpi className="rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 p-4"><p className="text-sm text-slate-500 dark:text-slate-400">考试日预计记忆水平</p><b className="mt-1 block text-2xl tabular-nums">{expired?'已过考试日':Math.round(100*estimated)+'%'}</b></div>
    </div>
    <p className="text-sm text-slate-500 dark:text-slate-400">跨天成功指自评记得或很熟悉；预测按当前状态且不再复习估算，未检测题按零计，并非考试成绩。</p>
    <div><h3 className="text-base font-bold mb-3">最近 7 天学习活动</h3><div ref={daysRef} className="grid grid-cols-7 gap-1.5 sm:gap-2">{Array.from({length:7},(_,i)=>{const d=localDay(now-(6-i)*DAY),r=activity[d];return <div key={d} data-anime-day className="bg-slate-50 dark:bg-slate-800 rounded-xl p-2.5 text-center"><b className="text-base tabular-nums">{r?.attempts||0}</b><p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">{d.slice(5)}</p><p className="text-xs sm:text-sm text-blue-600 dark:text-blue-300 font-semibold tabular-nums">+{r?.new||0}</p></div>;})}</div><p className="text-sm text-slate-500 mt-2">上：回忆次数 · 下：新题数</p></div>
    <div ref={chapterBarsRef}><h3 className="text-base font-bold mb-3">章节稳定记忆进度</h3><div className="space-y-2.5">{chapters.map(([name,row])=><div key={name}><div className="flex justify-between text-sm mb-1"><span>{name}</span><span className="tabular-nums font-medium">{row.stable}/{row.total}</span></div><div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"><div data-anime-bar-x className="bg-emerald-500 h-full" style={{width:100*row.stable/row.total+'%'}}/></div></div>)}</div></div>
    <div><div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h3 className="text-base font-bold">全题库记忆热力图</h3><label className="text-sm">筛选 <select className="border rounded-xl px-2.5 py-1.5 bg-transparent dark:bg-slate-900 dark:border-slate-700" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);setSelected(null);}}><option value="all">全部</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
      <div className="flex flex-wrap gap-3 mb-3">{Object.entries(labels).map(([k,v])=><span key={k} className="text-sm flex items-center gap-1.5"><span className={'w-3.5 h-3.5 rounded '+colors[k]}/>{v} {groups[k]}</span>)}</div>
      <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">{visible.slice(currentPage*120,(currentPage+1)*120).map(e=><button key={e.id} title={formatDisplayQuestionId(e.id)+' '+labels[e.level]} aria-label={'第'+(e.i+1)+'题 '+labels[e.level]} aria-pressed={selected===e.id} onClick={event=>runSharedElementTransition({fromEl:event.currentTarget,toSelector:'[data-qbank-memory-detail]',name:'memory-detail',update:()=>setSelected(e.id)})} className={'rounded-md min-h-9 text-xs font-bold '+colors[e.level]+(selected===e.id?' ring-2 ring-blue-600 ring-offset-1':'')}>{e.i+1}</button>)}</div>
      {visible.length>120&&<div className="flex justify-between items-center mt-3 text-sm"><button disabled={!currentPage} className="disabled:opacity-30" onClick={()=>setPage(currentPage-1)}>上一页</button><span>{currentPage+1}/{Math.ceil(visible.length/120)}</span><button disabled={(currentPage+1)*120>=visible.length} className="disabled:opacity-30" onClick={()=>setPage(currentPage+1)}>下一页</button></div>}
      {!visible.length&&<p className="text-sm text-slate-500">当前分类暂无题目</p>}
      {selected&&!detail&&getQuestion&&!detailError&&<p data-qbank-memory-detail className="mt-3 text-xs text-slate-500">正在从私密题库读取题目…</p>}
      {selected&&!detail&&getQuestion&&detailError&&<p data-qbank-memory-detail role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">{detailError}</p>}
      {detail&&<div data-qbank-memory-detail className="mt-3 border rounded-xl p-3 dark:border-slate-700 space-y-2"><p className="text-xs text-slate-500">{formatDisplayQuestionId(selected)} · {labels[memoryLevel(card,now)]}</p><p className="font-medium">{detail.question}</p><p className="text-sm">预计记忆率：{card?.stability?Math.round(100*recallProbability(card,now))+'%':'暂无'} · 下次复习：{card?card.phase==='review'?new Date(card.due).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'短时强化 '+(card.strengthCount||0)+'/3':'未安排'}</p><p className="text-xs text-slate-500">检测 {card?.reps||0} 次 · 跨期遗忘 {card?.lapses||0} 次</p><button className="text-blue-600 dark:text-blue-300 font-bold text-sm" onClick={()=>onPractice(selected)}>{card?'立即强化':'学习此题'}</button></div>}    </div>
  </section>;
}
