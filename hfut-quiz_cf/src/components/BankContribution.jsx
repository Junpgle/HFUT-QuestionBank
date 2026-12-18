import {readExtensionDraft,clearExtensionDraft,inferExtensionSourceType} from '../utils/extensionContribution.js';
import {useState,useEffect,useLayoutEffect,useRef,useId} from 'react';
import {useSharedModalTransition} from '../utils/studyMotion.js';
import {UploadCloud,ChevronDown,ChevronRight,ChevronLeft,Check,CheckCircle2,FileJson,BookOpen,LibraryBig,Plus,ShieldCheck,X,RefreshCw,ExternalLink,AlertCircle} from 'lucide-react';
import {api} from '../api';
import {safeGet} from '../utils/storage';
import {getBankCacheKey} from '../config/quizConfig';
import {CATEGORIES,SOURCES,MAX_BANK_BYTES,inspectQuestions,validateSubmission,normalizeGitHubProfile} from '../utils/communityBankContract.js';
import {correctionAttribution,defaultCorrectionName} from '../utils/correctionAttribution.js';
const field='w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const panel='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4 shadow-sm';
const button='inline-flex min-w-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50';
const secondary='inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800';
const label='block space-y-1.5 min-w-0 text-sm font-semibold text-slate-700 dark:text-slate-200';
const hint='text-xs leading-relaxed font-normal text-slate-500 dark:text-slate-400';
const subPanel='rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900';
const statuses={pending:'待处理',processing:'正在生成 PR',review:'待人工审核',merged:'已采纳（随正式版本发布）',closed:'未采纳 / PR 已关闭',cancelled:'已撤回'};
export function BankContributionHistory(){
 const [items,setItems]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{setBusy(true);setError('');try{const r=await api.request('/bank-contributions');if(!Array.isArray(r?.items))throw Error('无法读取投稿记录');setItems(r.items);}catch(e){setError(e.message);}finally{setBusy(false);}};
 useEffect(()=>{load();},[]);
 return <section className={panel}><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-bold text-sm"><UploadCloud size={17} className="text-blue-600 dark:text-blue-400"/>我的题库投稿</h2><button type="button" disabled={busy} onClick={load} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"><RefreshCw size={13} className={busy?'animate-spin':''}/>刷新</button></div>
 {error&&<p role="alert" className="text-xs text-red-600">{error}</p>}
 {items===null&&!error?<p className="text-xs text-slate-500">加载中…</p>:items?.length===0?<p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">暂无投稿记录</p>:items?.map(r=><div key={r.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="min-w-0 break-words text-sm font-semibold">{r.name}</p><span className={'rounded-md px-2 py-1 text-xs font-semibold '+(r.status==='merged'?'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400':r.status==='pending'||r.status==='processing'||r.status==='review'?'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400':'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400')}>{statuses[r.status]||r.status}</span></div><p className="text-xs text-slate-500">{r.question_count} 题 · {r.target_subject?'增量投稿 · ':''}{r.contributor}</p>{r.review_note&&<p className="text-xs text-slate-500">{r.review_note}</p>}
 <div className="flex gap-3 text-xs text-blue-600 dark:text-blue-400">{r.pr_number&&<a target="_blank" rel="noreferrer" href={'https://github.com/Junpgle/HFUT-QuestionBank/pull/'+Number(r.pr_number)}><span className="inline-flex items-center gap-1">查看 PR<ExternalLink size={12}/></span></a>}{r.status==='pending'&&<button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{const x=await api.request('/bank-contributions/cancel','POST',{id:r.id});if(!x?.success)throw Error('撤回未确认');await load();}catch(e){setError(e.message);setBusy(false);}}}>撤回投稿</button>}</div></div>)}
 </section>;
}
export function BankContribution({customSubjects=[],initialSubject='',fromExtension=false,officialSubjects=[],user,onRequireLogin}){
 const [extension]=useState(()=>fromExtension?readExtensionDraft():null);
 const [hasExtension,setHasExtension]=useState(!!extension?.report);
 const [open,setOpen]=useState(!!initialSubject||fromExtension),[local,setLocal]=useState(initialSubject),[file,setFile]=useState(null),[name,setName]=useState(()=>extension?.draft?.name||customSubjects.find(s=>s.id===initialSubject)?.name||''),[category,setCategory]=useState('公共课程'),[sourceType,setSourceType]=useState(fromExtension?inferExtensionSourceType(extension?.draft?.source):'个人整理'),[source,setSource]=useState(extension?.draft?.source||''),[license,setLicense]=useState(''),[alias,setAlias]=useState(()=>defaultCorrectionName(user)),[anonymous,setAnonymous]=useState(false),[rights,setRights]=useState(false),[consent,setConsent]=useState(false),[report,setReport]=useState(extension?.report||null),[busy,setBusy]=useState(false),[message,setMessage]=useState(extension?.error||''),[sent,setSent]=useState(false);
 const [githubProfile,setGithubProfile]=useState(''),[githubCoauthorConsent,setGithubCoauthorConsent]=useState(false);
 let githubError='';try{if(!anonymous)normalizeGitHubProfile(githubProfile);}catch(e){githubError=e.message;}
 const [targetSubject,setTargetSubject]=useState(''),[mode,setMode]=useState('new'),[step,setStep]=useState(1),[expanded,setExpanded]=useState(false);
 const dialog=useRef(null),scrollBody=useRef(null),titleId=useId(),closeButton=useRef(null);
 const dialogTransition=useSharedModalTransition({dialog:true,panelSelector:'[data-qbank-contribution-dialog]'});
 useLayoutEffect(()=>{if(!open)return;const el=dialog.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close();};},[open]);
 useLayoutEffect(()=>{scrollBody.current?.scrollTo({top:0,behavior:'instant'});},[step,sent]);
 const close=()=>{if(!busy)dialogTransition.close(()=>setOpen(false));};
 const changeMode=value=>{setMode(value);setTargetSubject('');setConsent(false);};
 const target=officialSubjects.find(s=>s.id===targetSubject);
 const attribution=correctionAttribution(alias,anonymous);
 const clear=()=>{if(fromExtension)clearExtensionDraft();setHasExtension(false);setReport(null);setExpanded(false);setConsent(false);setRights(false);setMessage('');setSent(false);};
 const preview=async()=>{
  setBusy(true);setMessage('');setReport(null);setExpanded(false);setRights(false);setConsent(false);
  try{
   let rows;
   if(local){
    const sub=customSubjects.find(s=>s.id===local);
    const bank=await safeGet(getBankCacheKey(local))||sub?.questionBank;
    if(!bank)throw Error('本地题库不存在，请重新导入');
    rows=Object.entries(bank).flatMap(([chapter,qs])=>qs.map(q=>({...q,category:q.category||chapter})));
   }else{
    if(!file)throw Error('请选择 JSON 文件或现有本地题库');
    if(file.size>MAX_BANK_BYTES)throw Error('文件超过 5 MB，请精简题库后重试');
    const raw=JSON.parse(await file.text());rows=Array.isArray(raw)?raw:raw?.questions;
   }
   setReport(inspectQuestions(rows));
  }catch(e){setMessage(e.message||'解析失败');}
  finally{setBusy(false);}
 };
 const submit=async e=>{
  e.preventDefault();if(step!==2||!report||busy||!rights||!consent||attribution.error||sent||(mode==='append'&&!target))return;
  setBusy(true);setMessage('');
  try{
   const {submission}=validateSubmission({name:target?.name||name,category:target?.category||category,targetSubject,sourceType,source,license,contributor:attribution.contributor,githubProfile:anonymous?'':githubProfile,githubCoauthorConsent:!anonymous&&githubCoauthorConsent,hasRights:rights,publishConsent:consent,questions:report.questions});
   const r=await api.request(targetSubject?'/bank-contributions/append':'/bank-contributions','POST',submission);
   if(!r?.success||(targetSubject&&r.targetSubject!==targetSubject))throw Error('未确认投稿成功，请重试');
   if(fromExtension)clearExtensionDraft();setHasExtension(false);setSent(true);setMessage(r.reviewTrigger==='manual'?'投稿已保存，自动审核暂未启动。系统将定期检查积压投稿，维护者也可手动处理，请在账号与数据中查看状态。':'投稿已提交。请在账号与数据中查看审核状态。');
  }catch(e){setMessage(targetSubject&&e.status===404?'增量投稿服务尚未部署，请联系维护者或稍后重试。':e.message||'投稿失败');}
  finally{setBusy(false);}
 };
 const next=()=>{if(!report||report.conflicts.length||busy||(mode==='append'&&!target))return;setMessage('');setStep(2);};
 const restart=()=>{setLocal('');setFile(null);setTargetSubject('');setMode('new');setName('');setSource('');setLicense('');setGithubProfile('');setGithubCoauthorConsent(false);setRights(false);setStep(1);clear();};
 const canNext=!!report&&!report.conflicts.length&&!busy&&(mode==='new'||!!target);
 return <>
  <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={event=>{if(!user){onRequireLogin?.();return;}dialogTransition.open(event.currentTarget,()=>setOpen(true));}} className="group flex w-full items-center gap-3 sm:gap-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900">
   <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"><UploadCloud size={22}/></span>
   <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800 dark:text-slate-100">贡献题库</span><span className="mt-1 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">分享本地题库，或补充已有课程</span></span>
   <span className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-blue-600 group-hover:bg-blue-50 dark:text-blue-400 dark:group-hover:bg-blue-950/30"><span className="hidden sm:inline">开始投稿</span><ChevronRight size={18}/></span>
  </button>
  {open&&<dialog ref={dialog} data-qbank-contribution-dialog aria-labelledby={titleId} onCancel={e=>{e.preventDefault();close();}} className="m-auto w-full overflow-hidden rounded-2xl sm:rounded-[1.75rem] border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/55 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" style={{width:'min(54rem, calc(100% - var(--qbank-safe-left) - var(--qbank-safe-right) - 1.5rem))'}}>
   <form onSubmit={submit} className="flex min-h-0 max-h-[inherit] flex-col" style={{maxHeight:'min(calc(var(--qbank-viewport-height) * .9), calc(var(--qbank-safe-height) - 1.5rem))'}}>
    <header className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4 dark:border-slate-800">
     <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"><UploadCloud size={21}/></span>
     <div className="min-w-0 flex-1"><h2 id={titleId} className="text-base font-bold sm:text-lg">贡献题库</h2><p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">共同完善 Qbank 题库</p></div>
     <button ref={closeButton} autoFocus type="button" aria-label="关闭贡献题库" disabled={busy} onClick={close} className="-m-1 rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-slate-200"><X size={22}/></button>
    </header>
    {user&&!sent&&<nav aria-label="投稿步骤" className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-4 py-2.5 sm:px-6 dark:border-slate-800">
     {[{n:1,label:'选择题库'},{n:2,label:'完善信息'}].map(({n,label:txt})=><div key={n} className="flex min-w-0 flex-1 items-center gap-2">{n===2&&<div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/>}<span aria-current={step===n?'step':undefined} className={'flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm font-semibold '+(step===n?'text-blue-600 dark:text-blue-400':'text-slate-500 dark:text-slate-400')}><span className={'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold '+(step===n?'bg-blue-600 text-white':step>n?'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400':'bg-slate-100 dark:bg-slate-800')}>{step>n?<Check size={14}/>:n}</span>{txt}</span>{n===1&&<div className="h-px flex-1 bg-slate-200 dark:bg-slate-700"/>}</div>)}
    </nav>}
    <div ref={scrollBody} role="region" aria-label="投稿内容" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/70 px-4 py-4 sm:px-6 sm:py-5 dark:bg-slate-950/40" style={{WebkitOverflowScrolling:'touch'}}>
     {!user?<div className="py-5 text-center space-y-3"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"><FileJson size={28}/></span><p className="font-semibold text-sm">{hasExtension?'已收到扩展题库草稿（'+report.questions.length+' 题），登录后继续投稿。':extension?.error||'登录后即可贡献题库。'}</p><p className={hint}>草稿不会自动发布，登录后可以继续核对。</p></div>:sent?<div className="flex flex-col items-center gap-3 py-8 text-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"><CheckCircle2 size={32}/></span><h3 className="text-lg font-bold">投稿已提交</h3><p role="status" className={hint}>{message}</p><p className={hint}>审核通过后，新增题目将随正式版本发布。</p></div>:step===1?<div className="space-y-4">
      <section className={subPanel+' space-y-3'}><h3 className="text-sm font-bold">投稿方式</h3>
       <div role="group" aria-label="投稿方式" className="grid grid-cols-2 gap-2 sm:gap-3">{[{id:'new',icon:Plus,title:'创建新题库',desc:'分享一门新课程'},{id:'append',icon:LibraryBig,title:'补充已有题库',desc:'新增题目，不覆盖原题'}].map(({id,icon:Icon,title,desc})=><button key={id} type="button" aria-pressed={mode===id} disabled={busy} onClick={()=>changeMode(id)} className={'relative flex min-w-0 flex-col items-start gap-2 rounded-xl border p-3 text-left transition '+(mode===id?'border-blue-300 bg-blue-50/70 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300':'border-slate-200 text-slate-600 hover:border-blue-200 dark:border-slate-700 dark:text-slate-300')}><Icon size={19}/><span className="text-xs sm:text-sm font-bold">{title}</span><span className="text-xs leading-relaxed opacity-75">{desc}</span>{mode===id&&<Check size={14} className="absolute right-2.5 top-3"/>}</button>)}</div>
       {mode==='append'&&<label className={label}>目标题库<select aria-label="目标题库" className={field} disabled={busy} value={targetSubject} onChange={e=>{setTargetSubject(e.target.value);setConsent(false);}}><option value="">请选择要补充的题库</option>{officialSubjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><span className={hint}>机器人会跳过重复或冲突题，原题和学习记录不变。</span></label>}
      </section>
      <section className={subPanel+' space-y-3'}><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">题库文件</h3><span className={hint}>JSON · 最多 5 MB / 2000 题（超过 1.5 MB 自动分片）</span></div>
       {hasExtension?<div className="flex items-start gap-3 rounded-xl bg-blue-50 p-3 dark:bg-blue-950/40"><CheckCircle2 size={20} className="shrink-0 text-blue-600 dark:text-blue-400"/><div className="min-w-0 flex-1"><p className="text-sm font-bold text-blue-700 dark:text-blue-300">已载入学习通扩展草稿</p><p className="mt-1 text-xs text-blue-600 dark:text-blue-400">{report.questions.length} 道题，无需重新选择文件。</p><button type="button" onClick={()=>{setFile(null);setLocal('');clear();}} className="mt-2 text-xs font-semibold text-blue-600 underline dark:text-blue-400">更换题库</button></div></div>:<fieldset disabled={busy} className="space-y-3">
        {customSubjects.length>0&&<label className={label}>本地自定义题库<select className={field} value={local} onChange={e=>{const id=e.target.value;setLocal(id);setFile(null);if(id)setName(customSubjects.find(s=>s.id===id)?.name||'');clear();}}><option value="">上传 JSON 文件</option>{customSubjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        {!local&&<label className="group relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50/50 focus-within:ring-2 focus-within:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:bg-blue-950/30"><FileJson size={25} className="text-blue-600 dark:text-blue-400"/><span className="max-w-full break-all text-sm font-semibold">{file?.name||'点击选择 Qbank JSON'}</span><span className={hint}>{file?Math.ceil(file.size/1024)+' KB · 点击更换':'Excel / Word 请先从首页导入为本地题库'}</span><input aria-label="上传 Qbank JSON" type="file" accept=".json,application/json" className="sr-only" onChange={e=>{setFile(e.target.files?.[0]||null);clear();}}/></label>}
        {local&&<p className="text-xs leading-relaxed text-amber-700 dark:text-amber-400">本地导入器可能曾补全缺失答案，请与原文件核对后投稿。</p>}
        <button type="button" disabled={busy||(!local&&!file)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/60 px-3 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-40 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-400 dark:hover:bg-blue-950/60" onClick={preview}>{busy?'正在检查…':report?'重新检查题库':'检查并预览题库'}</button>
       </fieldset>}
       {report&&<div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-700/50 dark:bg-slate-800/60">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"><CheckCircle2 size={15} className={report.conflicts.length?'text-amber-500':'text-emerald-500'}/>检查结果</div>
        <div className="grid grid-cols-3 divide-x divide-slate-200 text-center dark:divide-slate-700">{[[report.questions.length,'题目'],[report.chapters,'章节'],[report.missingExplanation,'缺解析']].map(([n,t])=><div key={t} className="min-w-0 px-1"><p className="text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{n}</p><p className={hint}>{t}</p></div>)}</div>
        <p className={hint}>疑似重复 {report.duplicates.length} 组 · 答案冲突 {report.conflicts.length} 组。重复题由审核者判断。</p>
        {report.conflicts.length>0&&<p role="alert" className="text-xs text-red-600 dark:text-red-400">请先核对冲突题：{report.conflicts.slice(0,10).map(x=>x.join(' / ')).join('；')}</p>}
        <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)} className="flex w-full items-center justify-between rounded-lg border-t border-slate-200 pt-2 text-xs font-semibold text-blue-600 dark:border-slate-700 dark:text-blue-400">{expanded?'收起题目预览':'查看前 5 题'}<ChevronDown size={16} className={expanded?'rotate-180 transition-transform':'transition-transform'}/></button>
        {expanded&&<div className="space-y-2">{report.questions.slice(0,5).map((q,i)=><div key={i} className="rounded-lg bg-white p-3 text-xs leading-relaxed [overflow-wrap:anywhere] dark:bg-slate-900"><p className="font-medium">{i+1}. {q.question}</p><p className="mt-1 text-slate-500 dark:text-slate-400">答案：{q.rawAnswer.map(a=>q.options[a]).join('；')}</p></div>)}<p className={hint}>其余题目请在原题库核对。</p></div>}
       </div>}
      </section>
     </div>:<div className="space-y-4">
      <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3 dark:border-blue-900/50 dark:bg-blue-950/30"><BookOpen size={20} className="shrink-0 text-blue-600 dark:text-blue-400"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-blue-700 dark:text-blue-300">{target?.name||name||'新题库'}</p><p className="text-xs text-blue-600 dark:text-blue-400">{report?.questions.length} 道题 · {mode==='append'?'增量投稿':'新建题库'}</p></div><button type="button" onClick={()=>setStep(1)} disabled={busy} className="shrink-0 text-xs font-semibold text-blue-600 dark:text-blue-400">修改</button></div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-start">
       <section className={subPanel+' space-y-3'}><h3 className="text-sm font-bold">题库信息</h3>
        {!target&&<label className={label}>课程名称<input required maxLength={100} className={field} value={name} disabled={busy} onChange={e=>{setName(e.target.value);setConsent(false);}} placeholder="例如：计算机网络"/></label>}
        {!target&&<label className={label}>课程分类<select className={field} value={category} disabled={busy} onChange={e=>{setCategory(e.target.value);setConsent(false);}}>{CATEGORIES.map(x=><option key={x}>{x}</option>)}</select></label>}
        <label className={label}>来源类型<select className={field} value={sourceType} disabled={busy} onChange={e=>{setSourceType(e.target.value);setConsent(false);}}>{SOURCES.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className={label}>题目来源<textarea required maxLength={500} rows={2} className={field+' resize-y'} disabled={busy} value={source} placeholder="课程、学期、原始链接或作者" onChange={e=>{setSource(e.target.value);setConsent(false);}}/></label>
        <label className={label}>分享授权或许可说明<input required maxLength={300} className={field} disabled={busy} placeholder="例如：本人原创并允许公开分享" value={license} onChange={e=>{setLicense(e.target.value);setConsent(false);}}/></label>
       </section>
       <div className="space-y-4">
        <section className={subPanel+' space-y-3'}><h3 className="text-sm font-bold">公开署名</h3><div className="flex items-center gap-2"><input aria-label="公开署名" className={field} disabled={anonymous||busy} maxLength={24} value={alias} onChange={e=>{setAlias(e.target.value);setConsent(false);}}/><label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold"><input type="checkbox" className="accent-blue-600" checked={anonymous} disabled={busy} onChange={e=>{setAnonymous(e.target.checked);if(e.target.checked){setGithubProfile('');setGithubCoauthorConsent(false);}setConsent(false);}}/>匿名投稿</label></div>{attribution.error&&<p className="text-xs text-red-600 dark:text-red-400">{attribution.error}</p>}<p className={hint}>审核通过后，署名会随题库或 PR 公开展示。</p><label className={label}>GitHub 主页 <span className={hint}>（选填）</span><input aria-label="GitHub 主页" type="url" inputMode="url" autoComplete="off" maxLength={100} className={field} disabled={anonymous||busy} value={githubProfile} onChange={e=>{setGithubProfile(e.target.value);setGithubCoauthorConsent(false);setConsent(false);}} placeholder="https://github.com/Junpgle"/></label>{githubError&&<p role="alert" className="text-xs text-red-600 dark:text-red-400">{githubError}</p>}<p className={hint}>填写后，审核机器人将核对 GitHub 账号并使用 GitHub noreply 邮箱添加共同作者，无需提供私人邮箱。匿名投稿不可填写。</p>{!anonymous&&githubProfile.trim()&&<label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" required checked={githubCoauthorConsent} disabled={busy} onChange={e=>{setGithubCoauthorConsent(e.target.checked);setConsent(false);}} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"/>我确认这是本人 GitHub 账号，并同意公开主页及将 GitHub 共同作者署名写入永久提交历史。</label>}</section>
        <section className={subPanel+' space-y-3'}><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-blue-600 dark:text-blue-400"/><h3 className="text-sm font-bold">分享确认</h3></div><p className={hint}>题目、来源、许可及署名（含选填的 GitHub 主页）将进入公开 GitHub PR（可能在境外处理），未审核前不会成为正式题库。不得包含姓名、学号、手机号、邮箱、未公开试卷或无权分享的资料；公开记录可能无法彻底删除。题库不附带学习记录。</p>
         <label className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800/60"><input type="checkbox" checked={rights} disabled={busy} onChange={e=>setRights(e.target.checked)} required className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"/>我确认有权公开分享这些题目，已核对答案及个人信息。</label>
         <label className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800/60"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)} required className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"/>我单独同意本次题库、来源、许可及所选署名（含选填的 GitHub 主页）提交给 GitHub 并公开展示（可能在境外处理）。</label>
        </section>
       </div>
      </div>
     </div>}
    </div>
    <footer className="shrink-0 border-t border-slate-100 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
     {message&&!sent&&user&&<p role="alert" className="mb-2 flex items-start gap-1.5 text-xs leading-relaxed text-red-600 dark:text-red-400"><AlertCircle size={15} className="shrink-0"/><span className="min-w-0 break-words">{message}</span></p>}
     <div className="flex items-center justify-between gap-2">{!user?<><button type="button" className={secondary} onClick={close}>关闭</button><button type="button" className={button} onClick={onRequireLogin}>登录并继续投稿</button></>:sent?<><button type="button" className={secondary} onClick={restart}>继续贡献</button><button type="button" className={button} onClick={close}>完成<Check size={16}/></button></>:step===1?<><span className="min-w-0 text-xs text-slate-500 dark:text-slate-400">第 1 步 / 共 2 步</span><button type="button" disabled={!canNext} className={button+' min-w-[8rem]'} onClick={next}>下一步<ChevronRight size={17}/></button></>:<><button type="button" disabled={busy} className={secondary} onClick={()=>{setMessage('');setStep(1);}}><ChevronLeft size={17}/>上一步</button><button type="submit" className={button+' min-w-[8rem]'} disabled={busy||!report||!!report?.conflicts.length||!rights||!consent||!!attribution.error||(mode==='append'&&!target)}>{busy?'提交中…':'提交审核'}</button></>}</div>
    </footer>
   </form>
  </dialog>}
 </>;
}
