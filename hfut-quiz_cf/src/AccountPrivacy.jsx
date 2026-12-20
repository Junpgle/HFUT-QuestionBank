import {shouldFocusCorrections} from './utils/correctionAdoptionNotice.js';
import { AppShell } from './components/layout/AppShell';
import { PageNav } from './components/layout/AppLayout.jsx';

import {BankContributionHistory} from './components/BankContribution.jsx';
import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {api} from './api';
import {PRIVACY_POLICY_VERSION} from './utils/privacyVersion.js';
import {CorrectionHistory} from './components/QuestionCorrection.jsx';
import {privacyNavigation} from './utils/privacyNavigation.js';
import localforage from 'localforage';
import {ArrowRight,AlertCircle,CheckCircle2,ChevronRight,Cloud,CloudOff,Download,FileText,History,Loader2,LogOut,Mail,ShieldCheck,Trash2,UserRound,X} from 'lucide-react';
import {clearAllPrivateBankOfflineData} from './utils/privateBankOfflineStorage.js';
import {useSharedModalTransition} from './utils/studyMotion.js';

const surface='min-w-0 rounded-card border border-slate-200/90 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900';
const action='inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50';
const secondary=action+' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';
const primary=action+' bg-blue-600 text-white hover:bg-blue-700';
const danger=action+' bg-red-600 text-white hover:bg-red-700';
const subtle='text-sm leading-6 text-slate-600 dark:text-slate-400';
const labels={accepted:'已授权',withdrawn:'已暂停',outdated:'待重新确认',pending:'待确认'};
function readableDate(value){
 if(!value)return '—';
 const d=new Date(value.includes('T')?value:value.replace(' ','T')+'Z');
 return Number.isNaN(d.getTime())?value:new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'}).format(d);
}
function Row({icon:Icon,title,description,children,dangerous=false,stackedAtDesktop=false}){
 return <div className={'flex min-w-0 flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 '+(stackedAtDesktop?'lg:flex-col lg:items-stretch':'')}>
  <div className="flex min-w-0 items-start gap-3"><div className={'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl '+(dangerous?'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400':'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}><Icon size={19}/></div><div className="min-w-0"><h3 className={'text-sm font-semibold '+(dangerous?'text-red-600 dark:text-red-400':'text-slate-800 dark:text-slate-100')}>{title}</h3><p className={subtle}>{description}</p></div></div>
  <div className={'flex shrink-0 flex-wrap items-center gap-2 pl-[52px] sm:pl-0 '+(stackedAtDesktop?'lg:pl-[52px]':'')}>{children}</div>
 </div>;
}
function Section({title,children}){
 return <section className={surface}><h2 className="border-b border-slate-100 px-4 py-4 text-sm font-semibold dark:border-slate-800 sm:px-6">{title}</h2><div className="divide-y divide-slate-100 dark:divide-slate-800">{children}</div></section>;
}
function Modal({title,children,onClose,busy}){
 const ref=useRef(null);
 useEffect(()=>{const d=ref.current;d.showModal();return()=>{if(d.open)d.close();};},[]);
 return <dialog ref={ref} data-qbank-account-dialog aria-labelledby="account-dialog-title" onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onClick={e=>{if(e.target===ref.current&&!busy)onClose();}} className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
 <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800"><h2 id="account-dialog-title" className="text-base font-bold">{title}</h2><button type="button" aria-label="关闭" disabled={busy} onClick={onClose} className="-my-1.5 h-10 w-10 shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18}/></button></div>
 <div className="space-y-4 p-5">{children}</div></dialog>;
}
export default function AccountPrivacy(){
 const user=api.getCurrentUser();
 const [nav]=useState(()=>privacyNavigation(window.location.hash));
 const [focusCorrections]=useState(()=>shouldFocusCorrections(window.location.hash));
 const [status,setStatus]=useState(()=>api.getCachedPrivacyConsent()),[busy,setBusy]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [offlineUnavailable,setOfflineUnavailable]=useState(false);
 const [modal,setModal]=useState(''),[choice,setChoice]=useState(''),[consent,setConsent]=useState(false),[transferConsent,setTransferConsent]=useState(false),[,setWithdrawConfirm]=useState(false),[shareStats,setShareStats]=useState(true);
 const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(false),[clearLocal,setClearLocal]=useState(false),[deleted,setDeleted]=useState(false),[localWarning,setLocalWarning]=useState('');
 const [retry,setRetry]=useState(0);
 const dialogTransition=useSharedModalTransition({dialog:true,panelSelector:'[data-qbank-account-dialog]'});
 useEffect(()=>{
  let active=true;
  if(user){
   const cached=api.getCachedPrivacyConsent();
   if(cached)setStatus(cached);
   api.readPrivacyConsent().then(s=>{
    if(!active)return;
    if(!s)throw Error('无法读取授权状态');
    if(cached?.localOnly&&cached.accepted&&cached.version===PRIVACY_POLICY_VERSION&&!s.accepted&&s.state!=='withdrawn'){
     api.rememberLocalPrivacyConsent(cached);
     setStatus(cached);
    }else setStatus(s);
    setOfflineUnavailable(false);
   }).catch(e=>{
    if(active){setOfflineUnavailable(true);setError(e.message);}
   });
  }
  return()=>{active=false;};
 },[user?.id,retry]);
 const close=()=>{dialogTransition.close(()=>{setModal('');setPassword('');setConfirm(false);setClearLocal(false);setConsent(false);setTransferConsent(false);setWithdrawConfirm(false);setError('');});};
 function openPrivacy(event){const trigger=event?.currentTarget||null;dialogTransition.open(trigger,()=>{setError('');setMessage('');setChoice(status?.mode||'');setShareStats(status?.mode?!!status.shareStats:false);setConsent(false);setTransferConsent(false);setWithdrawConfirm(false);setModal('privacy');});}
 function changeChoice(value){setChoice(value);setConsent(false);setTransferConsent(false);setWithdrawConfirm(false);}
 async function savePrivacy(e){
  e.preventDefault();
  const offlineLocal=offlineUnavailable&&choice==='local';
  const missingConsent=!status?.accountAccepted&&(!consent||(!offlineLocal&&!transferConsent));
  if(busy||!choice||missingConsent||(offlineUnavailable&&choice!=='local'))return;
  setBusy('privacy');setError('');
  try{
   if(offlineLocal){
    const result=api.acceptLocalPrivacyConsent();
    if(!result?.accepted||!result.localOnly)throw Error('本地授权记录保存失败，请重试');
    setStatus(result);close();setMessage('已在本机记录授权。云同步仍关闭；后端恢复后可重新确认云端授权。');
    return;
   }
   const result=await api.acceptPrivacyConsent(consent,transferConsent,choice,shareStats);
   if(!result?.success||!result.accepted||result.mode!==choice)throw Error('未确认学习方式已更新，请重试');
   if(!shareStats){const uid=user.id;await Promise.all([localforage.removeItem('app_attempt_outbox_v1:'+uid),localforage.removeItem('app_private_attempt_outbox_v1:'+uid)].map(task=>task.catch(()=>{})));}
   setStatus(result);close();setMessage(choice==='cloud'?'已启用云同步，可以使用在线题库。':'已切换为本地学习，在线题库仍可使用。');
  }catch(e){setError(e.message);}finally{setBusy('');}
 }
 async function exportData(){
  if(busy)return;setBusy('export');setError('');setMessage('');
  try{const data=await api.exportAccountData();const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='qbank-account-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('数据已生成，请查看浏览器下载记录。');}catch(e){setError(e.message);}finally{setBusy('');}
 }
 async function remove(e){
  e.preventDefault();if(!user||busy||!password||!confirm)return;setBusy('delete');setError('');
  try{const result=await api.deleteAccount(password);if(!result?.success)throw Error('未确认云端注销成功，请重新登录核实或联系维护者');
   // 先释放常驻学习状态与同步任务，再清除本机数据，防止旧状态重新写入。
   flushSync(()=>window.dispatchEvent(new Event('qbank:reset-workspace')));
   setDeleted(true);setModal('');setPassword('');localStorage.removeItem('auth_token');localStorage.removeItem('user_info');
   window.dispatchEvent(new Event('app_user_changed'));
   try{if(clearLocal){await localforage.clear();await localforage.createInstance({name:'qbank-smart-learning',storeName:'learning_v1'}).clear();await clearAllPrivateBankOfflineData().catch(()=>{});localStorage.clear();sessionStorage.clear();}else{localStorage.removeItem('app_thread_cache_v1');sessionStorage.removeItem('app_report_bundle_cache_v1');}}
   catch{setLocalWarning('云端账号已注销，但本机数据清除未全部确认，请在浏览器设置中清除本站数据。');}
  }catch(e){setError(e.message||'注销未确认成功');}finally{setBusy('');}
 }
 const accepted=!!status?.accepted;
 const cloud=!!status?.cloudSync;
 const stateLabel=status?(accepted?(cloud?'云同步':'本地学习'):(labels[status.state]||'待确认')):'待核实';
 const reason=status?.accountAccepted&&!status?.mode?'请先选择学习数据保存方式。':status?.state==='withdrawn'?'你此前已撤回隐私授权，账号云服务目前处于暂停状态。':status?.state==='outdated'?'隐私政策与服务条款已更新，你此前确认的版本需要重新确认。':'你的账号尚未确认当前版本的隐私政策与服务条款。';
 const goBack=()=>{window.location.hash=nav.required&&accepted?nav.returnTo:'/';};
 const canGoBack=!(nav.required&&!accepted&&user&&!deleted);
 const backLabel=nav.required&&accepted&&nav.returnTo==='/report'?'返回原页面':'返回首页';
 return <AppShell><PageNav back={canGoBack?{label:backLabel,onClick:goBack}:undefined}/><main className="app-container w-full flex-1 pb-8 pt-5 text-slate-800 dark:text-slate-100 sm:pt-9">
 <div className="space-y-5 sm:space-y-6">
 <header className="flex flex-wrap items-center justify-between gap-3">{!canGoBack?<span className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400"><ShieldCheck size={17}/>隐私协议确认</span>:<span/>}<span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Qbank / ACCOUNT</span></header>
 <div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">账号与数据</h1><p className={subtle+' mt-1'}>管理个人资料、隐私授权与学习数据。</p></div>
 {deleted?<section className={surface+' p-6 space-y-4'}><h2 className="flex items-center gap-2 text-base font-semibold text-emerald-600"><CheckCircle2 size={22}/>账号已注销</h2><p className={subtle}>云端账号及关联个人明细已删除，旧令牌已失效。其他设备的本地副本及导出文件请自行清除。</p>{localWarning&&<p role="alert" className="text-sm text-amber-600">{localWarning}</p>}<a href="#/" onClick={()=>setTimeout(()=>window.location.reload(),0)} className={primary}>返回首页</a></section>:!user?<section className={surface+' p-6 space-y-4'}><h2 className="font-semibold">尚未登录</h2><p className={subtle}>登录后即可管理隐私授权和个人数据。</p><a href="#/" className={primary}>返回首页</a></section>:<>
 {(nav.required||status&&!accepted)&&<section aria-label={nav.required?'自动跳转原因':'隐私授权提示'} className="rounded-2xl border border-blue-200 bg-blue-50/80 p-4 dark:border-blue-900/70 dark:bg-blue-950/30 sm:p-5">
 <div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/60 dark:text-blue-300"><ShieldCheck size={22}/></div><div className="min-w-0 flex-1"><h2 className="font-semibold text-blue-900 dark:text-blue-200">{accepted?'隐私授权已完成':nav.required?'为什么跳转到这里？':status?.state==='withdrawn'?'云服务已暂停':'隐私协议需要确认'}</h2><p className="mt-1 text-sm leading-6 text-blue-800/90 dark:text-blue-200/90">{accepted?'你已确认当前协议，可以返回原页面继续学习。':status?reason+(nav.required?' 为保护个人信息，系统已自动跳转至此，请先选择授权方式。':' 请按需管理授权方式。'):'系统需要核实你的隐私协议状态，因此自动打开了账号管理页面。'}</p>{!accepted&&<p className="mt-1 text-xs leading-5 text-blue-700 dark:text-blue-300">登录并确认账号所需协议后，两种学习方式都可使用在线题库。启用云同步可跨设备同步；仅本地学习不上传个人学习记录。匿名统计贡献可独立关闭。</p>}<div className="mt-3 flex flex-wrap gap-2">{accepted?<a className={primary} href={'#'+nav.returnTo}>继续学习<ArrowRight size={16}/></a>:<><button className={primary} disabled={!status||!!busy} onClick={openPrivacy}>查看并管理授权<ArrowRight size={16}/></button>{status&&!accepted&&<button className={secondary} onClick={()=>api.logout()}>进入本地学习</button>}</>}</div></div></div></section>}
 {offlineUnavailable&&<div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">后端暂不可用，当前展示本机缓存的授权记录。仅本地学习可以继续；云同步必须等后端恢复后在线确认。</div>}
 {error&&!modal&&<div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"><AlertCircle size={18} className="shrink-0"/><span className="flex-1">{error}</span>{!status&&<button className="underline" onClick={()=>{setError('');setRetry(n=>n+1);}}>重试</button>}</div>}
 {message&&<div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"><CheckCircle2 size={18} className="shrink-0"/>{message}</div>}
 <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start">
 <aside className="space-y-4">
 <section className={surface+' overflow-hidden'}><div className="h-16 bg-blue-600"/><div className="px-5 pb-5"><div className="-mt-7 mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-blue-100 text-xl font-bold text-blue-700 dark:border-slate-900 dark:bg-blue-950 dark:text-blue-300">{String(user.username||'Q').slice(0,1).toUpperCase()}</div><p className="break-words text-lg font-bold">{user.username}</p><p className="mt-2 flex items-start gap-2 text-sm text-slate-500 dark:text-slate-400"><Mail size={16} className="mt-0.5 shrink-0"/><span className="min-w-0 break-all">{user.email}</span></p><div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800"><button type="button" onClick={()=>api.logout()} className={secondary+' w-full'}><LogOut size={16}/>退出登录</button></div></div></section>
 <section className={surface+' p-5'}><div className="flex items-center gap-3"><div className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl '+(accepted?'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400':'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400')}>{accepted?<Cloud size={20}/>:<CloudOff size={20}/>}</div><div><h2 className="text-sm font-semibold">云服务状态</h2><p className="text-xs text-slate-500 dark:text-slate-400">{cloud?'正常可用':status?'已关闭':'正在核实'}</p></div></div><p className={subtle+' mt-3'}>{cloud?'学习记录可在已登录设备间同步。':accepted?'在线题库可用，学习记录仅保存在当前设备。':'确认账号协议后可选择本地学习或云同步。'}</p></section>
 <Section title="账号操作"><Row stackedAtDesktop icon={ShieldCheck} title="撤回账号授权" description="停止账号服务并退出登录，未登录仅可使用自定义题库。"><button disabled={!!busy} className={secondary} onClick={async()=>{if(!window.confirm('撤回账号必要信息处理授权？账号云服务及统计贡献将停止，在线题库将锁定；已有数据不会自动删除。'))return;setBusy('withdraw');setError('');try{const result=await api.withdrawPrivacyConsent('all');if(!result?.success)throw Error('撤回未确认成功');api.logout();}catch(e){setError(e.message);}finally{setBusy('');}}}>撤回并退出</button></Row><Row stackedAtDesktop icon={Trash2} title="永久注销账号" description="删除账号与关联云端数据，此操作不可恢复。" dangerous><button disabled={!!busy} onClick={e=>{setError('');dialogTransition.open(e.currentTarget,()=>setModal('delete'));}} className={action+' border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40'}>注销账号<ChevronRight size={15}/></button></Row></Section>
 </aside>
 <div className="min-w-0 space-y-5">
 <Section title="隐私与安全">
 <Row icon={ShieldCheck} title="学习数据保存方式" description={status?'当前协议版本：'+status.version:'正在核实授权状态'}><span className={'rounded-full px-2.5 py-1 text-xs font-medium '+(accepted?'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300':'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>{stateLabel}</span><button disabled={!status||!!busy} onClick={openPrivacy} className={secondary}>管理授权<ChevronRight size={15}/></button></Row>
 <Row icon={FileText} title="隐私政策与服务条款" description="了解个人信息处理方式和服务使用规则"><a href="#/privacy" className={secondary}>隐私政策</a><a href="#/terms" className={secondary}>服务条款</a></Row>
 <Row icon={History} title="授权记录" description={'最近确认：'+readableDate(status?.consent?.terms_accepted_at)+(status?.withdrawal?' · 最近撤回：'+readableDate(status.withdrawal.withdrawn_at):'')}/>
 </Section>
 <Section title="数据管理">
 <Row icon={Download} title="下载个人数据" description="导出云端学习记录、历史贡献及授权信息（JSON）"><button onClick={exportData} disabled={!!busy} className={secondary}>{busy==='export'?<Loader2 size={16} className="animate-spin"/>:<Download size={16}/>}下载数据</button></Row>
 <Row icon={UserRound} title="学习数据报表" description={accepted?'查看'+(cloud?'云端及本地':'本地')+'学习记录':'确认账号协议后可查看学习报表，仍可下载个人数据。'}>{accepted&&<a href="#/report" className={secondary}>查看报表<ChevronRight size={15}/></a>}</Row>
 </Section>
 {accepted&&<><CorrectionHistory focusOnOpen={focusCorrections}/><BankContributionHistory/></>}

 </div></div>
 </>}
 <footer className="py-3 text-center text-xs text-slate-400">Qbank · 个人非官方开源学习工具</footer>
 </div>
 {modal==='privacy'&&<Modal title="选择学习数据保存方式" onClose={close} busy={!!busy}><form className="space-y-4" onSubmit={savePrivacy}>
 <p className={subtle}>当前状态：{stateLabel}。两种方式都可使用在线题库，可随时更改；原有云端数据不会自动删除。{offlineUnavailable?' 后端不可用时只能保存本地学习选择，不能在线启用云同步。':''}</p>
 <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">授权方式</legend>{[['cloud','启用云同步','解锁在线题库，学习进度、错题、收藏、智能学习及有效学习时长支持跨设备同步；现有可同步的本地记录也会合并上传。'],['local','仅本地学习','同样解锁在线题库，个人学习记录仅保存在当前设备，不上传云端。']].map(([value,title,desc])=><label key={value} className={'flex cursor-pointer items-start gap-3 rounded-xl border p-3 '+(choice===value?'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30':'border-slate-200 dark:border-slate-700')}><input className="mt-1 accent-blue-600" type="radio" name="privacy-choice" checked={choice===value} disabled={offlineUnavailable&&value==='cloud'} onChange={()=>changeChoice(value)}/><span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs leading-5 text-slate-500 dark:text-slate-400">{desc}</span></span></label>)}</fieldset>
 {choice&&!status?.accountAccepted&&<div className="space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"><label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" className="mt-1.5 accent-blue-600" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>我已阅读并同意 <a href="#/privacy" target="_blank" rel="noreferrer" className="text-blue-600 underline dark:text-blue-400">隐私政策</a> 和 <a href="#/terms" target="_blank" rel="noreferrer" className="text-blue-600 underline dark:text-blue-400">服务条款</a>。</span></label>{(!offlineUnavailable||choice==='cloud')&&<label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" className="mt-1.5 accent-blue-600" checked={transferConsent} onChange={e=>setTransferConsent(e.target.checked)}/><span>我单独同意 Cloudflare、Resend 可能在境外处理账号验证及安全保障所需的个人信息；启用云同步时还处理学习记录，已阅读 <a href="#/privacy" target="_blank" rel="noreferrer" className="text-blue-600 underline dark:text-blue-400">境外处理说明</a>。</span></label>}</div>}
 {choice&&<label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm leading-6 dark:bg-slate-800/50"><input type="checkbox" className="mt-1.5 accent-blue-600" checked={shareStats} disabled={offlineUnavailable} onChange={e=>setShareStats(e.target.checked)}/><span>参与答题统计（可选）<span className="block text-xs text-slate-500">经登录验证后，公开题库只保留按题汇总的正确/错误次数和选项分布。完整解锁私有题库时，还会记录题库编号、题目编号、随机答题回执 ID、答题正误和时间，并使用按题库隔离的去标识化哈希统计参与人数；不保存明文用户 ID、题干、选项、标准答案或作答原文。该哈希是伪名化标识，并非完全匿名数据。私有榜仅创建者和当前授权成员可见。关闭后停止新增，既有记录保留至题库版本更新或删除；撤销成员权限不清除已汇总记录。</span></span></label>}
 {error&&<p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" className={secondary} disabled={!!busy} onClick={close}>取消</button><button className={primary} type="submit" disabled={!!busy||!choice||(offlineUnavailable&&choice!=='local')||(!status?.accountAccepted&&(!consent||(!(offlineUnavailable&&choice==='local')&&!transferConsent)))}>{busy==='privacy'?'保存中…':offlineUnavailable?'仅保存本地授权':'保存授权设置'}</button></div>
 </form></Modal>}
 {modal==='delete'&&<Modal title="永久注销账号" onClose={close} busy={!!busy}><form onSubmit={remove} className="space-y-4"><div className="rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700 dark:bg-red-950/40 dark:text-red-300"><p className="font-semibold">此操作不可恢复</p>账号、学习记录、扩展同步、历史贡献及关联明细将被删除。匿名统计和服务商周期内保留的备份不在即时删除范围内，请先备份。</div><label className="block text-sm font-medium">当前密码<input autoComplete="current-password" type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 block min-h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 outline-none focus:ring-2 focus:ring-red-500 dark:border-slate-700"/></label><a href="#/reset-password" className="text-xs text-blue-600 underline dark:text-blue-400">忘记密码？通过邮箱找回</a><label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" className="mt-1.5" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>我确认永久注销当前账号，了解云端数据无法恢复。</label><label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" className="mt-1.5" checked={clearLocal} onChange={e=>setClearLocal(e.target.checked)}/>同时清空本浏览器所有 Qbank 本地数据（包括其他账号数据、自定义题库及备注；非必选）。</label>{error&&<p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button className={secondary} type="button" disabled={!!busy} onClick={close}>取消</button><button className={danger} type="submit" disabled={!!busy||!password||!confirm}>{busy==='delete'?'处理中…':'永久注销账号'}</button></div></form></Modal>}
 </main></AppShell>;
}
