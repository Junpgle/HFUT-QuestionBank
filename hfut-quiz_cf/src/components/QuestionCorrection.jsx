import {CORRECTION_TYPES,correctionSnapshot,isObjective,validateTypedCorrection,publicCorrectionText} from '../utils/correctionContract.js';
import {supplementSubject} from '../utils/supplementIds.js';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Flag,CheckCircle2,X} from 'lucide-react';
import {api} from '../api';
import {getQuestionSubjectId,formatDisplayQuestionId} from '../utils/questionId.js';
import {defaultCorrectionName,correctionAttribution} from '../utils/correctionAttribution.js';
import {useSharedModalTransition} from '../utils/studyMotion.js';
const supported=/^(?:L[1-7]-\d+|OLD-99-\d+|MG-\d+|HGD-MG-\d+|ENG-CUL-\d+|RELICS-\d+|MICROFILM-[1-9]\d*|COMM-[a-f0-9]{32}-Q[1-9]\d*|CQL-(?:XINGCE-2026-SPRING|HANZI|CAREER|SOCIOLOGY)-\d+|HGD-(?:SIZHENG|MAYUAN|JINGANG|XIGAI|XINGCE|GONGTONGTI)-Q\d+)$/;
const privateQuestion=/^PRV-([a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?)-Q[1-9]\d*$/;
const field='w-full rounded-xl border border-slate-300 bg-white dark:bg-slate-900 dark:border-slate-700 px-3 py-2 text-sm text-slate-800 dark:text-slate-100';
const action='text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 underline underline-offset-4';
export function QuestionCorrection({question,trialMode=false}){
 const user=api.getCurrentUser();
 const privateMatch=String(question?.id||'').match(privateQuestion);
 if(privateMatch){
  return trialMode?null:<CorrectionForm key={JSON.stringify([question.id,user?.id,user?.username,'private'])} question={question} user={user} privateBankId={privateMatch[1]}/>;
 }
 return (supported.test(question?.id||'')||supplementSubject(question?.id))?<CorrectionForm key={JSON.stringify([question.id,user?.id,user?.username])} question={question} user={user}/>:null;
}
function CorrectionForm({question,user,privateBankId=null}){
 const isPrivate=Boolean(privateBankId);
 const [open,setOpen]=useState(false),[proposed,setProposed]=useState(''),[reason,setReason]=useState(''),[name,setName]=useState(()=>defaultCorrectionName(user)),[anonymous,setAnonymous]=useState(false),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sent,setSent]=useState(false);
 const [kind,setKind]=useState('explanation'),[answer,setAnswer]=useState(()=>[...(question.rawAnswer||[])]),[answerText,setAnswerText]=useState(()=>String(question.options?.[0]||'')),[stem,setStem]=useState(question.question),[options,setOptions]=useState(()=>[...(question.options||[])]);
 const dialogRef=useRef(null);
 const dialogTransition=useSharedModalTransition({dialog:true,panelSelector:'[data-qbank-correction-dialog]'});
 const close=()=>{if(!busy)dialogTransition.close(()=>setOpen(false));};
 useLayoutEffect(()=>{
  if(!open||!user)return;
  const dialog=dialogRef.current;
  if(!dialog)return;
  if(!dialog.open)dialog.showModal();
  const viewport=window.visualViewport;
  const resize=()=>{if(viewport){dialog.style.setProperty('--correction-viewport-height',viewport.height+'px');dialog.style.setProperty('--correction-viewport-top',viewport.offsetTop+'px');}};
  resize();viewport?.addEventListener('resize',resize);viewport?.addEventListener('scroll',resize);
  return ()=>{viewport?.removeEventListener('resize',resize);viewport?.removeEventListener('scroll',resize);if(dialog.open)dialog.close();};
 },[open,!!user]);
 const baseline=correctionSnapshot(question),objective=isObjective(question.type),canEditOptions=['single','multiple'].includes(question.type);
 const showAnswer=kind==='answer'||kind==='both',showExplanation=kind==='explanation'||kind==='both';
 const original=(question.explanation||'暂无解析').trim();
 const changes=kind==='question'?{...(stem.trim()!==question.question.trim()?{stem}:{}),...(canEditOptions&&JSON.stringify(options)!==JSON.stringify(baseline.options)?{options}:{})}:{...(showAnswer?{answer:objective?answer:answerText}:{}),...(showExplanation?{explanation:proposed}: {})};
 const correction=validateTypedCorrection({kind,baseline,changes},question.question.trim(),original);
 const validProposal=(kind==='explanation'&&!isPrivate)?!!proposed.trim()&&proposed.trim()!==original&&publicCorrectionText(proposed.trim()):!!correction;
 const attribution=correctionAttribution(name,anonymous);
 const canSubmit=isPrivate?(!busy&&validProposal&&!!reason.trim()):(!busy&&consent&&!attribution.error&&validProposal&&!!reason.trim());
 const submit=async e=>{
  e.preventDefault();if(!canSubmit||!user)return;
  setBusy(true);setMessage('');
  try{
   if(isPrivate){
    const result=await api.submitPrivateBankCorrection(privateBankId,{questionId:question.id,stem:question.question,original,correction,reason:reason.trim(),anonymous});
    if(!result?.success)throw Error('未确认提交成功，请重试');
    setOpen(false);setSent(true);setMessage('已加密提交给私有题库创建者，等待核对更新。');
   }else{
    const result=await api.request('/question-corrections','POST',{subject:getQuestionSubjectId(question.id),questionId:question.id,stem:question.question,original,...(kind==='explanation'?{proposed:proposed.trim()}:{correction}),reason:reason.trim(),contributor:attribution.contributor,publishConsent:consent});
    if(!result?.success)throw Error('未确认提交成功，请重试');
    setOpen(false);setSent(true);setMessage('已提交，等待维护者审核 PR。');
   }
  }catch(e){setMessage(e.message||'提交失败，请重试');}finally{setBusy(false);}
 };
 return <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700 text-xs space-y-3">
  {question.contribution?.contributor&&<p className="text-slate-500 dark:text-slate-400">题目贡献者：{question.contribution.contributor}</p>}
  <div className="flex flex-wrap gap-2 items-center justify-between">
   {question.explanationCorrection?.contributor?<span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"><CheckCircle2 size={14}/> 感谢 {question.explanationCorrection.contributor} 帮助勘误</span>:<span className="text-slate-500 dark:text-slate-400">{isPrivate?'答案、题面及解析可加密反馈给题库创建者。':'答案、题面及解析均可反馈勘误。'}</span>}
   <button type="button" className={action+' inline-flex items-center gap-1'} onClick={e=>{if(open)close();else dialogTransition.open(e.currentTarget,()=>setOpen(true));}} disabled={sent}><Flag size={14}/>{sent?'已提交':open?'收起勘误':'反馈勘误'}</button>
  </div>
  {open&&(!user?<p>请先登录后提交勘误。</p>:<dialog ref={dialogRef} data-qbank-correction-dialog aria-label={isPrivate?'提交私有题库勘误':'提交题目勘误'} className="qbank-correction-dialog qbank-native-dialog rounded-2xl bg-white text-slate-800 shadow-2xl dark:bg-slate-900 dark:text-slate-100 backdrop:bg-black/55" onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>e.stopPropagation()}>
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
      <h2 className="font-semibold text-base">{isPrivate?'提交私有题库勘误':'提交题目勘误'}</h2>
      <button type="button" autoFocus aria-label="关闭勘误" disabled={busy} onClick={close} className="-m-1 rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20}/></button>
    </header>
    <div data-testid="correction-form-scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-3 px-4 py-3 text-sm">
    <fieldset className="space-y-2"><legend className="font-medium">勘误类型</legend><div className="grid grid-cols-2 gap-2">{Object.entries(CORRECTION_TYPES).map(([k,label])=><label key={k} className={'flex items-center gap-2 rounded-xl border p-2.5 cursor-pointer '+(kind===k?'border-blue-500 bg-blue-50 dark:bg-blue-950/40':'border-slate-200 dark:border-slate-700')}><input type="radio" name="correction-kind" checked={kind===k} onChange={()=>{setKind(k);setConsent(false);}} disabled={busy}/>{label}</label>)}</div></fieldset>
    {showAnswer&&<fieldset className="space-y-2"><legend className="font-medium">建议正确答案</legend>
     {objective?<><p className="text-slate-500 dark:text-slate-400">原答案：{baseline.answer.map(i=>String.fromCharCode(65+i)+' · '+baseline.options[i]).join('；')}</p>{baseline.options.map((o,i)=><label key={i} className={'flex items-start gap-2 rounded-lg border p-2 '+(answer.includes(i)?'border-blue-500 bg-blue-50 dark:bg-blue-950/40':'border-slate-200 dark:border-slate-700')}><input className="mt-0.5" type={question.type==='multiple'?'checkbox':'radio'} name={question.type==='multiple'?undefined:'correction-answer'} checked={answer.includes(i)} onChange={()=>setAnswer(v=>question.type==='multiple'?(v.includes(i)?v.filter(x=>x!==i):[...v,i]):[i])}/><span className="min-w-0 break-words">{String.fromCharCode(65+i)}. {o}</span></label>)}</>:<textarea className={field} rows={4} required maxLength={12000} value={answerText} onChange={e=>setAnswerText(e.target.value)} placeholder="填写完整参考答案"/>}
     {kind==='answer'&&<p className="text-amber-700 dark:text-amber-400">只修正答案，不覆盖原解析。若原解析也错误，请选择「答案及解析勘误」。</p>}
    </fieldset>}
    {showExplanation&&<label className="block space-y-1"><span>建议的完整解析</span><textarea className={field} rows={5} required maxLength={5000} value={proposed} onChange={e=>setProposed(e.target.value)} placeholder="请填写可直接替换原解析的内容"/></label>}
    {kind==='question'&&<div className="space-y-2"><label className="block space-y-1"><span>题干（按需修改）</span><textarea className={field} rows={4} maxLength={8000} value={stem} onChange={e=>setStem(e.target.value)}/></label>{canEditOptions&&options.map((o,i)=><label key={i} className="block space-y-1"><span>选项 {String.fromCharCode(65+i)}</span><textarea className={field} rows={2} maxLength={4000} value={o} onChange={e=>setOptions(v=>v.map((x,j)=>i===j?e.target.value:x))}/></label>)}<p className="text-slate-500">仅修正文字，不增删或交换选项；如答案也需修改，请在理由中说明，交由{isPrivate?'题库创建者':'维护者'}核对。</p></div>}
    {!validProposal&&<p className="text-xs text-slate-500 dark:text-slate-400" role="status">请填写与原内容不同的有效建议；答案数量须符合题型，不得增删、调换或重复选项，不得包含个人信息、链接或 HTML。</p>}
    <label className="block space-y-1"><span>勘误理由与依据（如教材、课件页码）</span><textarea className={field} rows={3} required maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder={isPrivate?'说明错误之处，并尽量提供原始判分、教材或课件依据':'说明错误之处，并尽量提供学习通原始判分、教材或课件依据'}/></label>
    {isPrivate?(
     <div className="space-y-2">
      <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={anonymous} disabled={busy} onChange={e=>setAnonymous(e.target.checked)} className="accent-blue-600"/>匿名反馈（不向创建者展示账号昵称）</label>
      <p className="text-slate-500 dark:text-slate-400 leading-relaxed">本勘误将加密发送给该私有题库创建者，仅创建者可见，不会提交到公开 GitHub PR；创建者核对后可通过更新题库版本生效。</p>
     </div>
    ):(
     <>
      <div className="space-y-2">
       <label className="block space-y-1"><span>公开署名</span><input className={field+' disabled:opacity-50 disabled:cursor-not-allowed'} maxLength={24} value={name} disabled={anonymous||busy} required={!anonymous} onChange={e=>{setName(e.target.value);setConsent(false);}} placeholder="默认使用注册昵称，可自行修改" aria-invalid={!anonymous&&!!attribution.error} aria-describedby="correction-attribution-help"/></label>
       <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={anonymous} disabled={busy} onChange={e=>{setAnonymous(e.target.checked);setConsent(false);}} className="accent-blue-600"/>匿名提交</label>
       <p id="correction-attribution-help" className={attribution.error?'text-red-600 dark:text-red-400':'text-slate-500 dark:text-slate-400'}>{anonymous?'本次将以「匿名用户」提交，不公开注册昵称或自选署名。':attribution.error||'默认使用注册昵称，可修改；署名将显示在公开 PR 及审核通过后的解析中。'}</p>
      </div>
      <p className="text-slate-500 dark:text-slate-400 leading-relaxed">审核通过前不会修改正式题库。建议、理由和所选署名方式会自动提交到公开的 GitHub PR，审核通过后会在答案解析旁显示贡献者。请勿填写真实姓名、邮箱、学号、电话、他人信息、链接或无权公开的资料。公开记录可能被第三方复制，无法保证彻底删除。</p>
      <label className="flex items-start gap-2 leading-relaxed"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/>{anonymous?'我单独同意将本次勘误内容以匿名方式提交给 GitHub 并公开展示（可能在境外处理）。':'我单独同意将本次勘误内容及当前署名提交给 GitHub 并公开展示（可能在境外处理）。'}</label>
     </>
    )}
    </div>
    <footer className="shrink-0 space-y-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
      {message&&!sent&&<p role="alert" className="text-xs text-red-600 dark:text-red-400">{message}</p>}
      <button disabled={!canSubmit} type="submit" className="w-full min-h-11 rounded-xl bg-blue-600 px-4 py-2 text-sm text-white font-semibold disabled:opacity-50">{busy?'提交中…':'提交勘误'}</button>
    </footer>
  </form></dialog>)}
  {!open&&message&&<p role="status" className={sent?'text-emerald-600':'text-red-600'}>{message}</p>}
 </div>;
}
const statuses={pending:'待处理',processing:'正在生成 PR',review:'待人工审核',merged:'已采纳（随正式版本发布）',closed:'PR 已关闭',conflict:'题库已更新或无法匹配，需重新核对',cancelled:'已撤回'};
const privateStatuses={open:'待创建者处理',resolved:'已处理',dismissed:'已忽略',cancelled:'已撤回'};
export function CorrectionHistory({focusOnOpen=false}={}){
 const sectionRef=useRef(null),didFocus=useRef(false);
 const [items,setItems]=useState(null),[privateItems,setPrivateItems]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{
  setBusy(true);setError('');
  try{
   const [publicResult,privateResult]=await Promise.all([
    api.request('/question-corrections'),
    api.getMyPrivateBankCorrections().catch(()=>({items:[]}))
   ]);
   if(!publicResult||!Array.isArray(publicResult.items))throw Error('无法读取勘误记录');
   setItems(publicResult.items);
   setPrivateItems(Array.isArray(privateResult?.items)?privateResult.items:[]);
  }catch(e){setError(e.message);}
  finally{setBusy(false);}
 };
 useEffect(()=>{load();},[]);
 useEffect(()=>{
  if(!focusOnOpen||didFocus.current||(!items&&!error))return;
  const section=sectionRef.current;if(!section)return;
  didFocus.current=true;
  section.scrollIntoView({block:'start',behavior:'auto'});
  section.focus({preventScroll:true});
 },[focusOnOpen,items,error]);
 return <section id="my-corrections" ref={sectionRef} tabIndex={-1} aria-labelledby="my-corrections-title" className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-3">
  <div className="flex justify-between gap-3 items-center"><h2 id="my-corrections-title" className="font-semibold text-sm">我的勘误</h2><button className={action} disabled={busy} onClick={load}>刷新</button></div>
  {error&&<p role="alert" className="text-xs text-red-600">{error}</p>}
  {items===null&&!error?<p className="text-xs text-slate-500">加载中…</p>:items?.length===0&&privateItems.length===0?<p className="text-xs text-slate-500">暂无勘误</p>:<>
   {items?.map(r=><div key={r.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1">
    <p className="text-sm line-clamp-2">{r.stem}</p><p className="text-xs text-slate-500">{r.question_id} · {CORRECTION_TYPES[r.kind]||'解析勘误'} · {statuses[r.status]||r.status} · {r.contributor}</p>
    <div className="flex gap-3">{r.pr_number&&<a className={action} href={'https://github.com/Junpgle/HFUT-QuestionBank/pull/'+Number(r.pr_number)} target="_blank" rel="noreferrer">查看 PR</a>}{r.status==='pending'&&<button disabled={busy} className={action} onClick={async()=>{setBusy(true);try{const result=await api.request('/question-corrections/cancel','POST',{id:r.id});if(!result?.success)throw Error('撤回未确认，请重试');await load();}catch(e){setError(e.message);setBusy(false);}}}>撤回</button>}</div>
   </div>)}
   {privateItems.length>0&&<div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-3">
    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">私有题库勘误</p>
    {privateItems.map(r=><div key={r.id} className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1">
     {r.stem&&<p className="text-sm line-clamp-2">{r.stem}</p>}
     <p className="text-xs text-slate-500">{r.bankName} · {formatDisplayQuestionId(r.questionId)} · {CORRECTION_TYPES[r.kind]||'解析勘误'} · {privateStatuses[r.status]||r.status}{r.anonymous?' · 匿名反馈':''}</p>
     {r.status==='open'&&<div className="flex gap-3"><button disabled={busy} className={action} onClick={async()=>{setBusy(true);try{const result=await api.cancelPrivateBankCorrection(r.bankId,r.id);if(!result?.success)throw Error('撤回未确认，请重试');await load();}catch(e){setError(e.message);setBusy(false);}}}>撤回</button></div>}
    </div>)}
   </div>}
  </>}
 </section>;
}
