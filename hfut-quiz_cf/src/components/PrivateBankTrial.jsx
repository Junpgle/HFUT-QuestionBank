import {useEffect,useMemo,useRef,useState} from 'react';
import {LockKeyhole,X} from 'lucide-react';
import {api} from '../api.js';
import {parsePrivateBank} from '../utils/privateBanks.js';
import {readPrivateBankTrialProgress,writePrivateBankTrialProgress,emptyPrivateBankTrialProgress,trialFingerprints} from '../utils/privateBankTrialProgress.js';

const primary='inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50';
const field='min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-indigo-400 dark:border-slate-700';
export function PrivateBankTrial({bank,currentUser,onRequireLogin,onClose,onUnlock,onStartTrial,unlockOnly=false,initialRows=[],initialContext=null,initialProgress=null}){
  const dialog=useRef(null);
  const uid=currentUser?.id;
  const [rows,setRows]=useState(()=>Array.isArray(initialRows)?initialRows:[]);
  const [loading,setLoading]=useState(false),[error,setError]=useState('');
  const [code,setCode]=useState(''),[redeeming,setRedeeming]=useState(false);
  const [progress]=useState(()=>{
    if(initialProgress)return initialProgress;
    const guest=readPrivateBankTrialProgress(bank.bankId,null);
    if(!uid)return guest;
    const own=readPrivateBankTrialProgress(bank.bankId,uid);
    const answers={...guest.answers,...own.answers},answeredOwn=new Set(Object.keys(own.answers||{}));
    const historyById=new Map([...(guest.history||[]),...(own.history||[])].filter(item=>item?.id).map(item=>[item.id,item]));
    return {
      ...guest,...own,answers,
      wrong:[...new Set([...(guest.wrong||[]).filter(id=>!answeredOwn.has(id)),...(own.wrong||[])])],
      favorites:[...new Set([...(guest.favorites||[]),...(own.favorites||[])])],
      mastered:[...new Set([...(guest.mastered||[]),...(own.mastered||[])])],
      memorized:[...new Set([...(guest.memorized||[]),...(own.memorized||[])])],
      correctStreaks:{...(guest.correctStreaks||{}),...(own.correctStreaks||{})},
      history:[...historyById.values()].sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)).slice(0,500)
    };
  });
  const bankData=useMemo(()=>rows.reduce((result,q)=>{(result[q.lectureId]??=[]).push(q);return result;},{}),[rows]);
  useEffect(()=>{
    const d=dialog.current;if(!d)return;
    if(!d.open)d.showModal();
    return()=>{if(d.open)d.close();};
  },[]);
  useEffect(()=>{
    if(Array.isArray(initialRows)&&initialRows.length)setRows(initialRows);
  },[initialRows]);
  const close=()=>{dialog.current?.close();onClose?.();};
  const load=async()=>{
    if(loading||rows.length)return;
    setLoading(true);setError('');
    try{
      const response=await api.getPrivateBankTrial(bank.bankId);
      if(!response?.payload?.questions?.length||response.payload.questions.length>30||response.payload.questions.length!==bank.trialCount)throw Error('试用内容校验失败');
      const normalized=parsePrivateBank(response.payload,{...bank,questionCount:response.payload.questions.length});
      const byId=new Map(Object.values(normalized).flat().map(q=>[q.id,q]));
      const next=response.payload.questions.map(q=>byId.get(q.id));
      if(next.some(q=>!q))throw Error('试用题目格式错误');
      setRows(next);
    }catch(err){setError(err.message||'试用题目读取失败');}
    finally{setLoading(false);}
  };
  const startTrial=()=>{
    if(!rows.length||!onStartTrial)return;
    dialog.current?.close();
    onStartTrial({bank,rows,bankData,progress});
  };
  const redeem=async event=>{
    event.preventDefault();
    if(!uid){close();onRequireLogin?.();return;}
    if(redeeming||!code.trim())return;
    setRedeeming(true);setError('');
    try{
      const result=await api.redeemPrivateBank(code.trim().replace(/\s+/g,'').toUpperCase(),bank.bankId);
      if(result?.bank?.bankId!==bank.bankId)throw Error('邀请码不属于当前题库');
      const answers=progress.answers||{};
      const wrongSet=new Set(progress.wrong||[]);
      const favorites=new Set(progress.favorites||[]);
      const mastered=new Set(progress.mastered||[]);
      const memorized=new Set(progress.memorized||[]);
      const correctStreaks=progress.correctStreaks||{};
      const historyById=new Map((progress.history||[]).filter(item=>item?.id).map(item=>[item.id,item]));
      let sampled=rows;
      if(!sampled.length&&bank.trialEnabled){
        try{
          const response=await api.getPrivateBankTrial(bank.bankId);
          if(response?.payload?.questions?.length>0&&response.payload.questions.length<=30){
            const normalized=parsePrivateBank(response.payload,{...bank,questionCount:response.payload.questions.length});
            const byId=new Map(Object.values(normalized).flat().map(q=>[q.id,q]));
            sampled=response.payload.questions.map(q=>byId.get(q.id)).filter(Boolean);
          }
        }catch{/* redemption succeeds independently; progress migration can be retried later */}
      }
      let fingerprints={};
      try{fingerprints=await trialFingerprints(sampled);}catch{/* fail closed for progress migration */}
      const context=initialContext&&typeof initialContext.mode==='string'
        ?initialContext
        :{mode:'dashboard',questionId:null};
      const brushed=Object.keys(answers).filter(id=>id.startsWith('PRV-'+bank.bankId+'-Q'));
      const resumeProgress={
        brushed,wrong:brushed.filter(id=>wrongSet.has(id)),
        favorites:[...favorites],mastered:[...mastered],memorized:[...memorized],correctStreaks,
        history:[...historyById.values()].sort((a,b)=>Date.parse(b.timestamp)-Date.parse(a.timestamp)).slice(0,500)
      };
      writePrivateBankTrialProgress(bank.bankId,uid,{...progress,answers,wrong:resumeProgress.wrong,...resumeProgress});
      if(uid)writePrivateBankTrialProgress(bank.bankId,null,emptyPrivateBankTrialProgress());
      dialog.current?.close();
      onUnlock?.(result.bank,{...context,fingerprints,progress:resumeProgress});
    }catch(err){setError(err.message||'解锁失败');}
    finally{setRedeeming(false);}
  };
  return <dialog ref={dialog} onCancel={event=>{event.preventDefault();close();}} aria-label={unlockOnly?'解锁完整题库':'私有题库试用与解锁'} className="qbank-modal-panel qbank-native-dialog m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-xl overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-black/60 dark:bg-slate-900 dark:text-slate-100">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="min-w-0"><h2 className="break-words text-lg font-bold">{unlockOnly?'解锁完整题库':bank.name}</h2><p className="mt-0.5 text-xs text-slate-500">共 {bank.questionCount} 题{bank.trialEnabled?' · 固定 '+bank.trialCount+' 题免费试用':''}</p></div>
      <button type="button" onClick={close} aria-label="关闭" className="shrink-0 rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={20}/></button>
    </header>
    <div className="space-y-4 p-4 sm:p-5">
      {!unlockOnly&&<p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">{bank.description}</p>}
      {!unlockOnly&&bank.trialEnabled&&<section className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/20">
        <div><h3 className="font-bold text-indigo-900 dark:text-indigo-200">免费体验完整题库界面</h3><p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">固定随机抽取 {bank.trialCount} 道题。进入后将直接使用 Qbank 正式题库主页、搜索、易错易混、速览、智能学习和答题界面；题目相关功能均只使用这批试用题。</p></div>
        {!rows.length?<button type="button" onClick={load} disabled={loading} className={primary+' w-full'}>{loading?'正在读取固定试用题…':'读取固定试用题'}</button>:<div className="space-y-2">
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">试用快照已就绪 · {rows.length} 道题 · 进度仅保存在本机</p>
          <button type="button" onClick={startTrial} className={primary+' w-full'}>进入完整题库主页</button>
        </div>}
      </section>}
      <section className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
        <h3 className="flex items-center gap-2 font-bold"><LockKeyhole size={17}/>解锁完整题库</h3>
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">{bank.contact||('请联系 '+(bank.creatorLabel||'题库创建者')+' 获取邀请码')}</p>
        <form onSubmit={redeem} className="flex flex-col gap-2 sm:flex-row">
          <input aria-label="当前题库邀请码" placeholder="输入 QB- 开头的邀请码" value={code} onChange={event=>setCode(event.target.value.toUpperCase())} className={field}/>
          <button type="submit" className={primary+' shrink-0'} disabled={redeeming||!!uid&&!code.trim()}>{uid?(redeeming?'正在解锁…':'解锁全部题库'):'登录后解锁'}</button>
        </form>
        <p className="text-xs text-slate-500">解锁时可继承本设备的试用学习记录；题目内容不会写入进度记录。</p>
      </section>
      {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
    </div>
  </dialog>;
}
