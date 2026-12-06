import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { api } from './api';
import { AppShell } from './components/layout/AppShell';
import { NavBar } from './components/layout/NavBar.jsx';
import { INPUT_CLASS, buttonClasses } from './components/ui/styles.js';

export default function PasswordReset() {
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const [step,setStep]=useState(1);
  const [waiting,setWaiting]=useState(false);
  const [seconds,setSeconds]=useState(0);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{
    if(seconds<=0)return;
    const timer=setTimeout(()=>setSeconds(n=>Math.max(0,n-1)),1000);
    return ()=>clearTimeout(timer);
  },[seconds]);

  async function sendCode(e) {
    e?.preventDefault();
    if(waiting||seconds>0)return;
    setWaiting(true);setError('');setMessage('');
    try{
      const result=await api.request('/password-reset/request','POST',
        {email:email.trim()},{skipAuth:true});
      setMessage(result.message||'如果该邮箱已注册，请检查收件箱和垃圾邮件。');
      setStep(2);
      setSeconds(60);
    }catch(err){setError(err.message||'邮件发送失败，请稍后再试');}
    finally{setWaiting(false);}
  }
  async function reset(e){
    e.preventDefault();
    setError('');setMessage('');
    if(!/^\d{6}$/.test(code)){setError('请输入邮件中的六位验证码');return;}
    if(password.length<8||password.length>128){setError('新密码长度为 8–128 位');return;}
    if(password!==confirm){setError('两次输入的密码不一致');return;}
    setWaiting(true);
    try{
      const result=await api.request('/password-reset/confirm','POST',{
        email:email.trim(),code,newPassword:password
      },{skipAuth:true});
      setPassword('');setConfirm('');setCode('');
      // Existing signed-in browser sessions are revoked server-side.
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_info');
      setMessage(result.message||'密码已修改成功，请重新登录');
      setStep(3);
    }catch(err){setError(err.message||'重置失败，请检查验证码后重试');}
    finally{setWaiting(false);}
  }
  const input=INPUT_CLASS;
  const button=buttonClasses('primary','lg','w-full');
  return (
    <AppShell nav={<NavBar />}>
    <main className="flex flex-1 items-center justify-center p-4 py-10">
      <section className="w-full max-w-md rounded-card border border-slate-200/90 bg-white p-6 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-blue-600/30 flex items-center justify-center mb-4">
            {step===3?<ShieldCheck size={32}/>:<KeyRound size={32}/>}
          </div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-slate-50">修改 / 找回密码</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Question-Bank · J's 通行证</p>
        </div>
        {error&&<p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
        {message&&<p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-200">{message}</p>}
        {step===1&&(
          <form onSubmit={sendCode} className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">请输入注册时填写的邮箱。我们会发送一次性验证码，确认后即可设置新密码；尚未激活的账号也可以通过此流程完成邮箱验证。</p>
            <label htmlFor="reset-email" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">绑定邮箱</label>
            <input id="reset-email" type="email" autoComplete="email" required maxLength={254}
              value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com" className={input}/>
            <button className={button} disabled={waiting}>{waiting?<Loader2 className="animate-spin" size={21}/>:<><Mail size={18} className="mr-2"/>发送验证码</>}</button>
          </form>
        )}
        {step===2&&(
          <form onSubmit={reset} className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">如该邮箱关联已注册账号，验证码会发送到 <strong className="break-all">{email}</strong>。有效期为 10 分钟，最多可尝试 5 次。</p>
            <label htmlFor="reset-code" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">邮件验证码</label>
            <input id="reset-code" type="text" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} required className={input+' text-center tracking-[0.3em]'}
              placeholder="6 位验证码" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/>
            <label htmlFor="reset-password" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">新密码</label>
            <input id="reset-password" type="password" autoComplete="new-password" minLength={8} maxLength={128}
              required className={input+' qbank-password-hidden'} placeholder="8–128 位" value={password} onChange={e=>setPassword(e.target.value)}/>
            <label htmlFor="reset-confirm" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">确认新密码</label>
            <input id="reset-confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required className={input+' qbank-password-hidden'}
              aria-invalid={!!confirm&&password!==confirm} aria-describedby={confirm&&password!==confirm?'reset-password-mismatch':undefined}
              placeholder="再次输入新密码" value={confirm} onChange={e=>setConfirm(e.target.value)}/>
            {confirm&&password!==confirm&&<p id="reset-password-mismatch" role="status" className="text-xs text-red-600 dark:text-red-400">两次输入的密码不一致</p>}
            <button disabled={waiting||!confirm||password!==confirm} className={button}>
              {waiting?<Loader2 className="animate-spin" size={21}/>:<><CheckCircle2 size={18} className="mr-2"/>验证并修改密码</>}
            </button>
            <button type="button" disabled={waiting||seconds>0} onClick={sendCode}
              className="mx-auto block rounded-lg px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 disabled:text-slate-400 dark:text-blue-400 dark:hover:bg-blue-950/40">
              {seconds>0?`${seconds} 秒后可重新发送`:'没有收到邮件？重新发送验证码'}
            </button>
            <button type="button" className="mx-auto block rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              onClick={()=>{setStep(1);setCode('');setPassword('');setConfirm('');setMessage('');setError('');}}>修改邮箱地址</button>
          </form>
        )}
        {step===3&&<p className="text-center text-sm text-slate-700 dark:text-slate-300 mb-5">
          新密码已生效，邮箱已完成验证。您可以使用用户名或绑定邮箱及新密码重新登录 Question-Bank 网页；已启用独立云同步的扩展也需要重新登录。如尚未完成隐私授权，请按登录后的提示确认。
        </p>}
        <a href="#/" className="mt-7 flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300">
          <ArrowLeft size={17}/> 返回 Question-Bank 登录页
        </a>
      </section>
    </main>
    </AppShell>
  );
}
