import {useEffect,useState} from 'react';
import {api} from './api';
import {PrivacyLinks,ConsentFields} from './components/PrivacyLinks.jsx';
import localforage from 'localforage';
import {ShieldCheck,Trash2,AlertTriangle} from 'lucide-react';

export default function AccountPrivacy(){
 const user=api.getCurrentUser();
 const [status,setStatus]=useState(null),[consent,setConsent]=useState(false),[transferConsent,setTransferConsent]=useState(false);
 const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(false),[clearLocal,setClearLocal]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[deleted,setDeleted]=useState(false),[localWarning,setLocalWarning]=useState('');
 const [scope,setScope]=useState('all'),[withdrawConfirm,setWithdrawConfirm]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{if(user)api.readPrivacyConsent().then(setStatus).catch(e=>setError(e.message));},[user?.id]);
 async function accept(e){
  e.preventDefault();if(busy||!consent||!transferConsent)return;setBusy(true);setError('');
  try{const result=await api.acceptPrivacyConsent(consent,transferConsent);if(!result?.success)throw Error('未确认保存成功');setStatus(result);setMessage('协议已确认，可以继续使用云服务。');setConsent(false);setTransferConsent(false);setWithdrawConfirm(false);}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function withdraw(e){
  e.preventDefault();if(busy||!withdrawConfirm)return;setBusy(true);setError('');setMessage('');
  try{const result=await api.withdrawPrivacyConsent(scope);if(!result?.success||result.state!=='withdrawn')throw Error('未确认撤回成功');setStatus(result);setWithdrawConfirm(false);setConsent(false);setTransferConsent(false);setMessage('已撤回同意，所有设备的账号云服务已暂停。');}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function exportData(){
  if(busy)return;setBusy(true);setError('');
  try{const data=await api.exportAccountData();const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='qbank-account-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e.message);}finally{setBusy(false);}
 }
 async function remove(e){
  e.preventDefault();if(!user||busy||!password||!confirm)return;
  setBusy(true);setError('');
  try{
   const result=await api.deleteAccount(password);
   if(!result?.success)throw Error('未确认云端注销成功，请重新登录核实或联系维护者');
   setPassword('');setDeleted(true);
   // Cloud deletion is confirmed. Remove session credentials before local cleanup.
   localStorage.removeItem('auth_token');localStorage.removeItem('user_info');
   try{
    if(clearLocal){
     await localforage.clear();
     await localforage.createInstance({name:'qbank-smart-learning',storeName:'learning_v1'}).clear();
     localStorage.clear();sessionStorage.clear();
    }else{
     localStorage.removeItem('app_thread_cache_v1');sessionStorage.removeItem('app_report_bundle_cache_v1');
    }
   }catch{setLocalWarning('云端账号已注销，但本机数据清除未全部确认，请在浏览器设置中清除本站数据。');}
  }catch(e){setError(e.message||'注销未确认成功');}finally{setBusy(false);}
 }
 const card='bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4';
 return <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-4 sm:py-10"><div className="max-w-2xl mx-auto space-y-5"><a href="#/" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">← 返回首页</a><h1 className="text-2xl font-bold">账号与数据</h1>{deleted?<section className={card}><h2 className="font-semibold text-emerald-600 flex items-center gap-2"><ShieldCheck size={20}/>账号已注销</h2><p className="text-sm leading-6">云端账号和关联个人明细已删除，旧登录令牌已失效。其他设备上的本地副本及已导出的文件请自行清除。</p>{localWarning&&<p className="text-sm text-amber-600">{localWarning}</p>}<a href="#/" onClick={()=>setTimeout(()=>window.location.reload(),0)} className="text-blue-600 underline">返回首页</a></section>:!user?<section className={card}><p className="text-sm">请先登录，才能管理账号、确认协议或注销。</p><a href="#/" className="text-blue-600 underline">前往登录</a></section>:<>
 <section className={card}><h2 className="font-semibold flex items-center gap-2"><ShieldCheck size={18}/>当前账号</h2><p className="text-sm font-medium break-all">{user.username}</p><p className="text-sm text-slate-500 break-all">{user.email}</p><div className="flex flex-wrap gap-4 text-sm">{status?.accepted&&<a href="#/report" className="text-blue-600 dark:text-blue-400 underline">查看学习数据与历史贡献</a>}<button type="button" disabled={busy} onClick={exportData} className="text-blue-600 dark:text-blue-400 underline disabled:opacity-50">下载我的云端数据</button><button type="button" onClick={()=>api.logout()} className="text-blue-600 dark:text-blue-400 underline">退出登录，仅本地学习</button></div></section>
 <section className={card}><h2 className="font-semibold">隐私与协议管理</h2><p className="text-sm font-medium">{status?.accepted?'已确认当前版本 '+status.version:status?.state==='withdrawn'?'已撤回同意 · 云服务已暂停':status?.state==='outdated'?'协议已更新，请重新确认':status?'尚未确认当前协议':'正在读取协议状态…'}</p>
 {status&&!status.accepted&&<><div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 p-4 text-sm leading-6"><p className="font-semibold mb-1">关于本次协议更新</p><p>已补充隐私政策、服务条款、境外处理说明及撤回机制。未确认或撤回时，普通刷题云同步、智能学习云同步、扩展同步和个人在线状态暂停。你仍可下载现有云端数据、注销账号，或退出登录使用本地题库。没有新增收集项目。</p></div><form className="space-y-4" onSubmit={accept}><ConsentFields {...{consent,setConsent,transferConsent,setTransferConsent}}/><button type="submit" disabled={busy||!consent||!transferConsent} className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-medium disabled:opacity-50">同意并继续使用云服务</button></form></>}
 {status?.consent&&<p className="text-xs text-slate-500">上次确认版本：{status.consent.policy_version} · {status.consent.terms_accepted_at}（UTC）</p>}
 {status?.withdrawal&&<p className="text-xs text-slate-500">最近撤回：{status.withdrawal.withdrawn_at}（UTC） · {status.withdrawal.scope==='transfer'?'境外处理':'全部同意'}{status.withdrawal.resumed_at?' · 已重新确认':''}</p>}
 {status?.state!=='withdrawn'&&status&&<form onSubmit={withdraw} className="border-t border-slate-200 dark:border-slate-700 pt-4 space-y-3"><h3 className="font-semibold text-sm">{status.accepted?'撤回同意':'拒绝当前协议'}</h3><p className="text-sm text-slate-500 leading-6">撤回或拒绝不会注销账号，也不会立即删除旧数据。所有设备的账号云服务暂停，重新主动同意后可恢复。仅为身份核验、数据保存保护和行使个人权利保留必要处理。</p><label className="flex gap-2 text-sm"><input type="radio" name="withdrawScope" checked={scope==='all'} onChange={()=>setScope('all')}/>撤回/拒绝全部个人信息处理同意</label><label className="flex gap-2 text-sm"><input type="radio" name="withdrawScope" checked={scope==='transfer'} onChange={()=>setScope('transfer')}/>仅撤回/拒绝境外处理同意（同样暂停云服务）</label><label className="flex gap-2 text-sm"><input type="checkbox" checked={withdrawConfirm} onChange={e=>setWithdrawConfirm(e.target.checked)}/>我确认暂停账号云服务</label><button type="submit" disabled={busy||!withdrawConfirm} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm disabled:opacity-50">{status.accepted?'确认撤回':'确认拒绝'}</button></form>}
 {message&&<p role="status" className="text-sm text-emerald-600">{message}</p>}<PrivacyLinks account={false}/></section>
 <section className={card}><h2 className="font-semibold text-red-600 dark:text-red-400 flex items-center gap-2"><Trash2 size={18}/>永久注销账号</h2><div className="rounded-xl bg-red-50 dark:bg-red-950/30 p-4 text-sm leading-6 text-red-800 dark:text-red-200"><p className="flex items-center gap-2 font-medium"><AlertTriangle size={16}/>此操作不可恢复</p><p className="mt-2">账号、错题收藏、刷题历史、智能学习、扩展云同步、个人历史贡献及关联明细将被永久删除。匿名汇总统计与按服务商周期保留的备份不在即时删除范围内。请先备份需要的数据。</p></div><form className="space-y-4" onSubmit={remove}><label className="block text-sm">当前密码<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} className="block w-full mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent p-3 outline-none focus:ring-2 focus:ring-red-500"/></label><a href="#/reset-password" className="text-xs text-blue-600 dark:text-blue-400 underline">忘记密码？通过邮箱找回</a><label className="flex items-start gap-2 text-sm leading-6"><input className="mt-1" type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)} required/><span>我确认永久注销当前账号，了解云端数据无法恢复。</span></label><label className="flex items-start gap-2 text-sm leading-6"><input className="mt-1" type="checkbox" checked={clearLocal} onChange={e=>setClearLocal(e.target.checked)}/><span>同时清空本浏览器所有 Qbank 本地数据（包括本机其他账号的学习数据、自定义题库及备注；非必选）。</span></label><button type="submit" disabled={busy||!confirm||!password} className="rounded-xl bg-red-700 px-5 py-3 text-white text-sm font-semibold disabled:opacity-50">{busy?'处理中…':'永久注销账号'}</button></form></section>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}</>}</div></main>;
}
