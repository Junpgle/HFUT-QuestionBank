import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowRight,ClipboardCheck,KeyRound,Loader2,LockKeyhole,X} from 'lucide-react';
import {api} from '../api.js';

const INVITE_CODE_PATTERN=/QB-[A-F0-9]{32}/i;

function cleanLabel(value,maxLength=120){
  return String(value||'').replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,maxLength);
}

function normalizeInviteCode(value){
  const match=String(value||'').toUpperCase().match(INVITE_CODE_PATTERN);
  return match?.[0]||'';
}

function parseInviteText(value){
  const text=String(value||'').slice(0,12000);
  const code=normalizeInviteCode(text);
  if(!code)return null;
  const line=(label)=>text.match(new RegExp('(?:^|\\n)\\s*'+label+'\\s*[：:]\\s*([^\\r\\n]+)','i'))?.[1]||'';
  const countText=line('题量').match(/[0-9]+/);
  return {
    code,
    bankName:cleanLabel(line('题库')),
    category:cleanLabel(line('分类'),60),
    description:cleanLabel(line('简介'),180),
    questionCount:countText?Number(countText[0]):0
  };
}

function readInviteFromLocation(){
  try{
    const url=new URL(window.location.href);
    // Qbank uses createHashRouter: route path and its search string both live
    // inside the URL fragment. Keep the route path while consuming invite data.
    const routeFragment=url.hash.replace(/^#/,'');
    const queryIndex=routeFragment.indexOf('?');
    const routePath=queryIndex>=0
      ?routeFragment.slice(0,queryIndex)
      :(routeFragment.startsWith('/')?routeFragment:'');
    const fragmentQuery=queryIndex>=0
      ?routeFragment.slice(queryIndex+1)
      :(!routePath?routeFragment:'');
    const params=new URLSearchParams(fragmentQuery);
    const code=normalizeInviteCode(
      params.get('qbank-invite')||
      params.get('invite')||
      url.searchParams.get('qbank-invite')||
      url.searchParams.get('invite')
    );
    if(!code)return null;
    const invite={
      code,
      bankName:cleanLabel(params.get('qbank-name')||url.searchParams.get('qbank-name')),
      category:cleanLabel(params.get('qbank-category')||url.searchParams.get('qbank-category'),60),
      description:cleanLabel(params.get('qbank-description')||url.searchParams.get('qbank-description'),180),
      questionCount:Number(params.get('qbank-count')||url.searchParams.get('qbank-count'))||0
    };
    ['qbank-invite','invite','qbank-name','qbank-category','qbank-description','qbank-count'].forEach(key=>params.delete(key));
    ['qbank-invite','invite','qbank-name','qbank-category','qbank-description','qbank-count'].forEach(key=>url.searchParams.delete(key));
    const remaining=params.toString();
    url.hash=routePath
      ?routePath+(remaining?'?'+remaining:'')
      :(remaining?'?'+remaining:'/');
    window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
    return invite;
  }catch{return null;}
}

export function PrivateBankInvitePrompt({currentUser,onRequireLogin,onUnlockPrivateBank,loginOpen=false,showClipboardButton=true}){
  const [invite,setInvite]=useState(null);
  const [open,setOpen]=useState(false);
  const [redeeming,setRedeeming]=useState(false);
  const [error,setError]=useState('');
  const [clipboardMessage,setClipboardMessage]=useState('');
  const [feedback,setFeedback]=useState('');
  const resumeAfterLoginRef=useRef(false);
  const autoClipboardCheckedRef=useRef(false);

  const acceptInvite=useCallback(payload=>{
    if(!payload?.code)return;
    setInvite(payload);
    setError('');
    setClipboardMessage('');
    setFeedback('');
    resumeAfterLoginRef.current=!currentUser;
    setOpen(true);
  },[currentUser]);

  useEffect(()=>{
    const fromUrl=readInviteFromLocation();
    if(fromUrl)acceptInvite(fromUrl);
    const onHashChange=()=>{
      const next=readInviteFromLocation();
      if(next)acceptInvite(next);
    };
    const onPaste=event=>{
      const pasted=event.clipboardData?.getData('text/plain')||event.clipboardData?.getData('text')||'';
      const parsed=parseInviteText(pasted);
      if(parsed)acceptInvite(parsed);
    };
    window.addEventListener('hashchange',onHashChange);
    document.addEventListener('paste',onPaste,true);
    return ()=>{
      window.removeEventListener('hashchange',onHashChange);
      document.removeEventListener('paste',onPaste,true);
    };
  },[acceptInvite]);

  useEffect(()=>{
    if(!invite)return;
    if(!currentUser&&loginOpen)setOpen(false);
    else if(resumeAfterLoginRef.current)setOpen(true);
  },[currentUser,invite,loginOpen]);

  useEffect(()=>{
    if(autoClipboardCheckedRef.current)return;
    autoClipboardCheckedRef.current=true;
    let active=true;
    const detectIfAlreadyAllowed=async()=>{
      if(!navigator.clipboard?.readText||!navigator.permissions?.query)return;
      try{
        const permission=await navigator.permissions.query({name:'clipboard-read'});
        if(!active||permission.state!=='granted')return;
        const text=await navigator.clipboard.readText();
        const parsed=parseInviteText(text);
        if(active&&parsed)acceptInvite(parsed);
      }catch{
        // Browsers that do not expose clipboard-read permission fall back to
        // the explicit button or the normal paste event.
      }
    };
    detectIfAlreadyAllowed();
    return ()=>{active=false;};
  },[acceptInvite]);

  const checkClipboard=async()=>{
    setClipboardMessage('');
    if(!navigator.clipboard?.readText){
      setClipboardMessage('当前浏览器不支持剪贴板读取。可以直接粘贴完整分享内容，Qbank 会自动识别。');
      return;
    }
    try{
      const text=await navigator.clipboard.readText();
      const parsed=parseInviteText(text);
      if(parsed)acceptInvite(parsed);
      else setClipboardMessage('剪贴板中没有发现有效的 Qbank 邀请码。');
    }catch{
      setClipboardMessage('浏览器未授权读取剪贴板。请将分享内容粘贴到任意输入框，Qbank 会自动识别。');
    }
  };

  const dismiss=()=>{
    resumeAfterLoginRef.current=false;
    setOpen(false);
    setInvite(null);
    setError('');
  };

  const redeem=async()=>{
    if(!invite?.code||redeeming)return;
    if(!currentUser){
      resumeAfterLoginRef.current=true;
      setOpen(false);
      onRequireLogin?.();
      return;
    }
    setRedeeming(true);
    setError('');
    try{
      const result=await api.redeemPrivateBank(invite.code);
      if(!result?.bank)throw new Error('服务器没有返回题库授权信息');
      onUnlockPrivateBank?.(result.bank);
      resumeAfterLoginRef.current=false;
      setInvite(null);
      setOpen(false);
      setFeedback(result.bank.owner?'你是该题库创建者，已经拥有访问权限，不会消耗邀请码。':result.alreadyUnlocked?'你已经拥有这份题库的访问权限，无需重复兑换。':'兑换成功，题库已加入「我解锁的」。');
    }catch(err){
      setError(err.message||'邀请码兑换失败，请稍后重试');
    }finally{
      setRedeeming(false);
    }
  };

  return <>
    {open&&invite&&<div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/65 p-3 sm:p-5" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="private-bank-invite-title" className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
        <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300"><LockKeyhole size={21}/></span>
            <div className="min-w-0"><h2 id="private-bank-invite-title" className="font-bold">收到一份 Qbank 私有题库邀请</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">确认后才会验证邀请码，不会自动兑换。</p></div>
          </div>
          <button type="button" onClick={dismiss} aria-label="关闭邀请" className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18}/></button>
        </header>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">邀请题库</p>
            <h3 className="mt-1 break-words text-base font-bold">{invite.bankName||'Qbank 私有题库'}</h3>
            {(invite.category||invite.questionCount>0)&&<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{[invite.category,invite.questionCount>0?invite.questionCount+' 道题':''].filter(Boolean).join(' · ')}</p>}
            {invite.description&&<p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">{invite.description}</p>}
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">邀请码</p>
            <code className="mt-1 block break-all text-sm font-bold tracking-wider text-slate-800 dark:text-slate-100">{invite.code}</code>
          </div>
          {!currentUser&&<p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">需要先登录 Qbank 账号。登录完成后，这个邀请窗口会自动恢复，你可以继续兑换。</p>}
          {error&&<p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <button type="button" onClick={redeem} disabled={redeeming} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
            {redeeming?<Loader2 size={16} className="animate-spin"/>:<KeyRound size={16}/>}
            {redeeming?'正在验证并兑换…':currentUser?'兑换并解锁':'登录后继续兑换'}
            {!redeeming&&<ArrowRight size={15}/>}
          </button>
          <button type="button" onClick={dismiss} disabled={redeeming} className="min-h-10 w-full rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">暂不处理</button>
        </div>
      </section>
    </div>}
    {!open&&showClipboardButton&&<div className="fixed bottom-24 left-3 z-[70] flex max-w-[calc(100vw-1.5rem)] flex-col items-start gap-2 sm:bottom-5 sm:left-5">
      {clipboardMessage&&<p role="status" className="max-w-xs rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">{clipboardMessage}</p>}
      {feedback&&<p role="status" className="max-w-xs rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs leading-relaxed text-emerald-700 shadow-lg dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300">{feedback}</p>}
      <button type="button" onClick={checkClipboard} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-600 shadow-lg backdrop-blur transition hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-300 dark:hover:text-indigo-300">
        <ClipboardCheck size={14}/>检测剪贴板邀请码
      </button>
    </div>}
  </>;
}
