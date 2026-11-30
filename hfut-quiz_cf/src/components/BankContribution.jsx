import {readExtensionDraft,clearExtensionDraft} from '../utils/extensionContribution.js';
import {useState,useEffect} from 'react';
import {UploadCloud,ChevronDown} from 'lucide-react';
import {api} from '../api';
import {safeGet} from '../utils/storage';
import {getBankCacheKey} from '../config/quizConfig';
import {CATEGORIES,SOURCES,MAX_BANK_BYTES,inspectQuestions,validateSubmission} from '../utils/communityBankContract.js';
import {correctionAttribution,defaultCorrectionName} from '../utils/correctionAttribution.js';
const field='w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm';
const panel='rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4';
const button='rounded-xl px-4 py-2.5 font-semibold text-sm bg-blue-600 text-white disabled:opacity-50';
const statuses={pending:'待处理',processing:'正在生成 PR',review:'待人工审核',merged:'已采纳（随正式版本发布）',closed:'未采纳 / PR 已关闭',cancelled:'已撤回'};
export function BankContributionHistory(){
 const [items,setItems]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{setBusy(true);setError('');try{const r=await api.request('/bank-contributions');if(!Array.isArray(r?.items))throw Error('无法读取投稿记录');setItems(r.items);}catch(e){setError(e.message);}finally{setBusy(false);}};
 useEffect(()=>{load();},[]);
 return <section className={panel}><div className="flex items-center justify-between"><h2 className="font-semibold text-sm">我的题库投稿</h2><button type="button" disabled={busy} onClick={load} className="text-xs text-blue-600 dark:text-blue-400">刷新</button></div>
 {error&&<p role="alert" className="text-xs text-red-600">{error}</p>}
 {items===null&&!error?<p className="text-xs text-slate-500">加载中…</p>:items?.length===0?<p className="text-xs text-slate-500">暂无投稿</p>:items?.map(r=><div key={r.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1"><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-slate-500">{r.question_count} 题 · {r.target_subject?'增量投稿 · ':''}{statuses[r.status]||r.status} · {r.contributor}</p>{r.review_note&&<p className="text-xs text-slate-500">{r.review_note}</p>}
 <div className="flex gap-3 text-xs text-blue-600 dark:text-blue-400">{r.pr_number&&<a target="_blank" rel="noreferrer" href={'https://github.com/Junpgle/HFUT-QuestionBank/pull/'+Number(r.pr_number)}>查看 PR</a>}{r.status==='pending'&&<button type="button" disabled={busy} onClick={async()=>{try{const x=await api.request('/bank-contributions/cancel','POST',{id:r.id});if(!x?.success)throw Error('撤回未确认');await load();}catch(e){setError(e.message);}}}>撤回投稿</button>}</div></div>)}
 </section>;
}
export function BankContribution({customSubjects=[],initialSubject='',fromExtension=false,officialSubjects=[],user,onRequireLogin}){
 const [extension]=useState(()=>fromExtension?readExtensionDraft():null);
 const [hasExtension,setHasExtension]=useState(!!extension?.report);
 const [open,setOpen]=useState(!!initialSubject||fromExtension),[local,setLocal]=useState(initialSubject),[file,setFile]=useState(null),[name,setName]=useState(()=>extension?.draft?.name||customSubjects.find(s=>s.id===initialSubject)?.name||''),[category,setCategory]=useState('公共课程'),[sourceType,setSourceType]=useState(fromExtension?'学习通自测':'个人整理'),[source,setSource]=useState(extension?.draft?.source||''),[license,setLicense]=useState(''),[alias,setAlias]=useState(()=>defaultCorrectionName(user)),[anonymous,setAnonymous]=useState(false),[rights,setRights]=useState(false),[consent,setConsent]=useState(false),[report,setReport]=useState(extension?.report||null),[busy,setBusy]=useState(false),[message,setMessage]=useState(extension?.error||''),[sent,setSent]=useState(false);
 const [targetSubject,setTargetSubject]=useState('');
 const target=officialSubjects.find(s=>s.id===targetSubject);
 const attribution=correctionAttribution(alias,anonymous);
 const clear=()=>{if(fromExtension)clearExtensionDraft();setHasExtension(false);setReport(null);setConsent(false);setMessage('');setSent(false);};
 const preview=async()=>{
  setBusy(true);setMessage('');setReport(null);
  try{
   let rows;
   if(local){
    const sub=customSubjects.find(s=>s.id===local);
    const bank=await safeGet(getBankCacheKey(local))||sub?.questionBank;
    if(!bank)throw Error('本地题库不存在，请重新导入');
    rows=Object.entries(bank).flatMap(([chapter,qs])=>qs.map(q=>({...q,category:q.category||chapter})));
   }else{
    if(!file)throw Error('请选择 JSON 文件或现有本地题库');
    if(file.size>MAX_BANK_BYTES)throw Error('文件超过 750 KB，请联系维护者');
    const raw=JSON.parse(await file.text());rows=Array.isArray(raw)?raw:raw?.questions;
   }
   setReport(inspectQuestions(rows));
  }catch(e){setMessage(e.message||'解析失败');}
  finally{setBusy(false);}
 };
 const submit=async e=>{
  e.preventDefault();if(!report||busy||!rights||!consent||attribution.error||sent)return;
  setBusy(true);setMessage('');
  try{
   const {submission}=validateSubmission({name:target?.name||name,category:target?.category||category,targetSubject,sourceType,source,license,contributor:attribution.contributor,hasRights:rights,publishConsent:consent,questions:report.questions});
   const r=await api.request(targetSubject?'/bank-contributions/append':'/bank-contributions','POST',submission);
   if(!r?.success||(targetSubject&&r.targetSubject!==targetSubject))throw Error('未确认投稿成功，请重试');
   if(fromExtension)clearExtensionDraft();setHasExtension(false);setSent(true);setMessage('投稿已提交。请在账号与数据中查看审核状态。');
  }catch(e){setMessage(targetSubject&&e.status===404?'增量投稿服务尚未部署，请联系维护者或稍后重试。':e.message||'投稿失败');}
  finally{setBusy(false);}
 };
 return <section className={panel}><button type="button" onClick={()=>{if(!user){onRequireLogin?.();return;}setOpen(v=>!v);}} className="w-full flex items-center justify-between gap-3 text-left"><span className="flex items-center gap-2 font-bold text-sm text-slate-800 dark:text-slate-100"><UploadCloud size={18} className="text-blue-600"/> 贡献题库</span><ChevronDown size={18} className={'text-slate-400 transition-transform '+(open?'rotate-180':'')}/></button>
 {open&&!user&&fromExtension&&<div className="space-y-2 text-sm"><p>{hasExtension?'已收到扩展题库草稿（'+report.questions.length+' 题），登录后继续投稿。':extension?.error}</p><button type="button" onClick={onRequireLogin} className={button}>登录并继续投稿</button></div>}
 {open&&user&&<form onSubmit={submit} className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
 <p className="text-xs text-slate-500 leading-relaxed">选择已导入的本地题库或上传 Qbank JSON。Excel、Word 可先在首页导入后直接选择，无需编程或 GitHub 账号。</p>
 <label className="block space-y-1">投稿方式<select className={field} disabled={busy||sent} value={targetSubject} onChange={e=>{setTargetSubject(e.target.value);setConsent(false);}}><option value="">创建新题库</option>{officialSubjects.map(s=><option key={s.id} value={s.id}>补充 · {s.name}</option>)}</select></label>
 {target&&<p className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3 text-xs text-blue-700 dark:text-blue-300">将补充至「{target.name}」。机器人会跳过重复题与答案/选项冲突题，只将新增题目提交人工审核，原有题目和学习记录不变。</p>}
 {!target&&<label className="block space-y-1">课程名称<input required maxLength={100} className={field} value={name} onChange={e=>{setName(e.target.value);setConsent(false);}}/></label>}
 <div className="grid sm:grid-cols-2 gap-3">{!target&&<label className="block space-y-1">分类<select className={field} value={category} onChange={e=>{setCategory(e.target.value);setConsent(false);}}>{CATEGORIES.map(x=><option key={x}>{x}</option>)}</select></label>}<label className="block space-y-1">来源类型<select className={field} value={sourceType} onChange={e=>{setSourceType(e.target.value);setConsent(false);}}>{SOURCES.map(x=><option key={x}>{x}</option>)}</select></label></div>
 <label className="block space-y-1">题目来源（课程、学期、原始链接或作者）<textarea required maxLength={500} rows={2} className={field} value={source} onChange={e=>{setSource(e.target.value);setConsent(false);}}/></label>
 <label className="block space-y-1">分享授权或许可说明<input required maxLength={300} className={field} placeholder="例如：本人原创并允许非商业公开分享" value={license} onChange={e=>{setLicense(e.target.value);setConsent(false);}}/></label>
 {hasExtension&&<div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3 text-sm text-blue-700 dark:text-blue-300 flex flex-wrap items-center justify-between gap-2"><span>已从学习通扩展载入 {report.questions.length} 道题，无需重新选择文件。</span><button type="button" onClick={clear} className="underline text-xs">清除草稿 / 更换题库</button></div>}
 {!hasExtension&&<fieldset disabled={busy||sent} className="space-y-3"><label className="block space-y-1">使用本地自定义题库<select className={field} value={local} onChange={e=>{const id=e.target.value;setLocal(id);setFile(null);if(id)setName(customSubjects.find(s=>s.id===id)?.name||'');clear();}}><option value="">改为上传 JSON</option>{customSubjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 {!local&&<label className="block space-y-1">上传 Qbank JSON<input key={local} type="file" accept=".json,application/json" className={field} onChange={e=>{setFile(e.target.files?.[0]||null);clear();}}/></label>}
 {local&&<p className="text-xs text-amber-700 dark:text-amber-400">本地导入器可能曾自动补全缺失答案。请对照原文件核对所有答案后再投稿。</p>}
 <button type="button" disabled={busy||(!local&&!file)} className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400" onClick={preview}>{busy?'处理中…':'检查并预览题库'}</button></fieldset>}
 {report&&<div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 space-y-2"><p className="font-semibold">{report.questions.length} 题 · {report.chapters} 个章节 · 缺解析 {report.missingExplanation} 题</p><p className="text-xs text-slate-500">疑似重复 {report.duplicates.length} 组（保留原题，交由审核者判断） · 答案冲突 {report.conflicts.length} 组</p>{report.conflicts.length>0&&<p className="text-red-600 text-xs">请先核对冲突题：{report.conflicts.slice(0,10).map(x=>x.join(' / ')).join('；')}</p>}{report.questions.slice(0,5).map((q,i)=><div key={i} className="border-t border-slate-200 dark:border-slate-700 pt-2 text-xs"><p>{i+1}. {q.question}</p><p className="text-slate-500">答案：{q.rawAnswer.map(a=>q.options[a]).join('；')}</p></div>)}<p className="text-xs text-slate-500">这里只展示前 5 题，请在原题库核对其余题目。</p></div>}
 <label className="block space-y-1">公开署名<input className={field} disabled={anonymous||sent} maxLength={24} value={alias} onChange={e=>{setAlias(e.target.value);setConsent(false);}}/></label><label className="flex gap-2 items-center"><input type="checkbox" checked={anonymous} onChange={e=>{setAnonymous(e.target.checked);setConsent(false);}}/>匿名投稿</label>
 {attribution.error&&<p className="text-xs text-red-600">{attribution.error}</p>}
 <p className="text-xs text-slate-500 leading-relaxed">题目、来源、许可和署名会进入公开 GitHub PR（可能在境外处理），未审核前不会成为正式题库。不得包含姓名、学号、手机号、邮箱、未公开试卷或无权分享的资料；公开记录可能无法彻底删除。题库不会附带学习记录。</p>
 <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={rights} onChange={e=>setRights(e.target.checked)} required className="mt-1"/>我确认有权公开分享这些题目，已核对答案及个人信息。</label>
 <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required className="mt-1"/>我单独同意本次题库、来源、许可及所选署名提交给 GitHub 并公开展示（可能在境外处理）。</label>
 <button type="submit" className={button} disabled={busy||sent||!report||!!report?.conflicts.length||!rights||!consent||!!attribution.error}>{sent?'已提交':busy?'提交中…':'提交审核'}</button>
 {message&&<p role="status" className={'text-xs '+(sent?'text-emerald-600':'text-red-600')}>{message}</p>}
 {sent&&<button type="button" className="text-sm font-semibold text-blue-600 dark:text-blue-400" onClick={()=>{setLocal('');setFile(null);setTargetSubject('');setName('');setSource('');setLicense('');setRights(false);clear();}}>继续贡献新题库</button>}
 </form>}
 </section>;
}
