import {supplementSubject} from '../utils/supplementIds.js';
import {useEffect,useState} from 'react';
import {Flag,CheckCircle2} from 'lucide-react';
import {api} from '../api';
import {getQuestionSubjectId} from '../utils/questionId.js';
import {defaultCorrectionName,correctionAttribution} from '../utils/correctionAttribution.js';
const supported=/^(?:L[1-7]-\d+|OLD-99-\d+|MG-\d+|HGD-MG-\d+|ENG-CUL-\d+|RELICS-\d+|MICROFILM-[1-9]\d*|COMM-[a-f0-9]{32}-Q[1-9]\d*|CQL-(?:XINGCE-2026-SPRING|HANZI|CAREER|SOCIOLOGY)-\d+|HGD-(?:SIZHENG|MAYUAN|JINGANG|XIGAI|XINGCE|GONGTONGTI)-Q\d+)$/;
const field='w-full rounded-xl border border-slate-300 bg-white dark:bg-slate-900 dark:border-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-100';
const action='text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 underline underline-offset-4';
export function QuestionCorrection({question}){
 const user=api.getCurrentUser();
 return (supported.test(question?.id||'')||supplementSubject(question?.id))?<CorrectionForm key={JSON.stringify([question.id,user?.id,user?.username])} question={question} user={user}/>:null;
}
function CorrectionForm({question,user}){
 const [open,setOpen]=useState(false),[proposed,setProposed]=useState(''),[reason,setReason]=useState(''),[name,setName]=useState(()=>defaultCorrectionName(user)),[anonymous,setAnonymous]=useState(false),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sent,setSent]=useState(false);
 const attribution=correctionAttribution(name,anonymous);
 const submit=async e=>{
  e.preventDefault();if(busy||!consent||!user||attribution.error)return;
  setBusy(true);setMessage('');
  try{
   const result=await api.request('/question-corrections','POST',{subject:getQuestionSubjectId(question.id),questionId:question.id,stem:question.question,original:question.explanation||'暂无解析',proposed:proposed.trim(),reason:reason.trim(),contributor:attribution.contributor,publishConsent:consent});
   if(!result?.success)throw Error('未确认提交成功，请重试');
   setOpen(false);setSent(true);setMessage('已提交，等待维护者审核 PR。');
  }catch(e){setMessage(e.message||'提交失败，请重试');}finally{setBusy(false);}
 };
 return <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700 text-xs space-y-3">
  {question.contribution?.contributor&&<p className="text-slate-500 dark:text-slate-400">题目贡献者：{question.contribution.contributor}</p>}
  <div className="flex flex-wrap gap-2 items-center justify-between">
   {question.explanationCorrection?.contributor?<span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"><CheckCircle2 size={14}/> 感谢 {question.explanationCorrection.contributor} 帮助勘误</span>:<span className="text-slate-500 dark:text-slate-400">解析可能存在错误，仅供参考。</span>}
   <button type="button" className={action+' inline-flex items-center gap-1'} onClick={()=>setOpen(v=>!v)} disabled={sent}><Flag size={14}/>{sent?'已提交':open?'收起勘误':'反馈勘误'}</button>
  </div>
  {open&&(!user?<p>请先登录后提交勘误。</p>:<form onSubmit={submit} onKeyDown={e=>e.stopPropagation()} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 sm:p-4 space-y-3">
    <p className="font-semibold text-sm">提交解析勘误</p>
    <label className="block space-y-1"><span>建议的完整解析</span><textarea className={field} rows={5} required maxLength={5000} value={proposed} onChange={e=>setProposed(e.target.value)} placeholder="请填写可直接替换原解析的内容"/></label>
    <label className="block space-y-1"><span>勘误理由与依据（如教材、课件页码）</span><textarea className={field} rows={3} required maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder="说明原解析哪里不准确，以及参考依据"/></label>
    <div className="space-y-2">
     <label className="block space-y-1"><span>公开署名</span><input className={field+' disabled:opacity-50 disabled:cursor-not-allowed'} maxLength={24} value={name} disabled={anonymous||busy} required={!anonymous} onChange={e=>{setName(e.target.value);setConsent(false);}} placeholder="默认使用注册昵称，可自行修改" aria-invalid={!anonymous&&!!attribution.error} aria-describedby="correction-attribution-help"/></label>
     <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={anonymous} disabled={busy} onChange={e=>{setAnonymous(e.target.checked);setConsent(false);}} className="accent-blue-600"/>匿名提交</label>
     <p id="correction-attribution-help" className={attribution.error?'text-red-600 dark:text-red-400':'text-slate-500 dark:text-slate-400'}>{anonymous?'本次将以「匿名用户」提交，不公开注册昵称或自选署名。':attribution.error||'默认使用注册昵称，可修改；署名将显示在公开 PR 及审核通过后的解析中。'}</p>
    </div>
    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">审核通过前不会修改正式题库。建议、理由和所选署名方式会自动提交到公开的 GitHub PR，审核通过后会在解析旁显示贡献者。请勿填写真实姓名、邮箱、学号、电话、他人信息、链接或无权公开的资料。公开记录可能被第三方复制，无法保证彻底删除。</p>
    <label className="flex items-start gap-2 leading-relaxed"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>{anonymous?'我单独同意将本次勘误内容以匿名方式提交给 GitHub 并公开展示（可能在境外处理）。':'我单独同意将本次勘误内容及当前署名提交给 GitHub 并公开展示（可能在境外处理）。'}</label>
    <button disabled={busy||!consent||!proposed.trim()||!reason.trim()||!!attribution.error} type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-white font-semibold disabled:opacity-50">{busy?'提交中…':'提交勘误'}</button>
  </form>)}
  {message&&<p role="status" className={sent?'text-emerald-600':'text-red-600'}>{message}</p>}
 </div>;
}
const statuses={pending:'待处理',processing:'正在生成 PR',review:'待人工审核',merged:'已采纳（随正式版本发布）',closed:'PR 已关闭',conflict:'题库已更新或无法匹配，需重新核对',cancelled:'已撤回'};
export function CorrectionHistory(){
 const [items,setItems]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{setBusy(true);setError('');try{const r=await api.request('/question-corrections');if(!r||!Array.isArray(r.items))throw Error('无法读取勘误记录');setItems(r.items);}catch(e){setError(e.message);}finally{setBusy(false);}};
 useEffect(()=>{load();},[]);
 return <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-3">
  <div className="flex justify-between gap-3 items-center"><h2 className="font-semibold text-sm">我的勘误</h2><button className={action} disabled={busy} onClick={load}>刷新</button></div>
  {error&&<p role="alert" className="text-xs text-red-600">{error}</p>}
  {items===null&&!error?<p className="text-xs text-slate-500">加载中…</p>:items?.length===0?<p className="text-xs text-slate-500">暂无勘误</p>:items?.map(r=><div key={r.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1">
   <p className="text-sm line-clamp-2">{r.stem}</p><p className="text-xs text-slate-500">{r.question_id} · {statuses[r.status]||r.status} · {r.contributor}</p>
   <div className="flex gap-3">{r.pr_number&&<a className={action} href={'https://github.com/Junpgle/HFUT-QuestionBank/pull/'+Number(r.pr_number)} target="_blank" rel="noreferrer">查看 PR</a>}{r.status==='pending'&&<button disabled={busy} className={action} onClick={async()=>{try{const result=await api.request('/question-corrections/cancel','POST',{id:r.id});if(!result?.success)throw Error('撤回未确认，请重试');await load();}catch(e){setError(e.message);}}}>撤回</button>}</div>
  </div>)}
 </section>;
}
