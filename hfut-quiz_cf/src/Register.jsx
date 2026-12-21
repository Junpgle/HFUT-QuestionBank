import { useState, useEffect, useRef } from 'react';
import { UserPlus, Mail, Loader2, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { api } from './api';
import { AuthLayout, AuthSteps } from './components/layout/AuthLayout.jsx';
import { INPUT_CLASS, buttonClasses } from './components/ui/styles.js';
import {ConsentFields} from './components/PrivacyLinks.jsx';

const Register = () => {
    const [step, setStep] = useState(1);
    const [consent,setConsent]=useState(false),[transferConsent,setTransferConsent]=useState(false);
    const [formData, setFormData] = useState({ username: '', email: '', password: '', confirmPassword: '', code: '' });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', isError: false });
    const [showLoginAfterVerifyHint, setShowLoginAfterVerifyHint] = useState(false);

    // 倒计时状态
    const [countdown, setCountdown] = useState(0);

    const msgTimerRef = useRef(null);
    const redirectTimerRef = useRef(null);
    // 防止快速连点或表单重复提交导致同一验证码并发验证。
    const verifyInFlightRef = useRef(false);
    const verificationCompleteRef = useRef(false);

    useEffect(() => () => {
        if (msgTimerRef.current) clearTimeout(msgTimerRef.current);
        if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    }, []);

    // 处理倒计时逻辑
    useEffect(() => {
        let timer;
        if (countdown > 0) {
            timer = setInterval(() => setCountdown(c => c - 1), 1000);
        }
        return () => clearInterval(timer);
    }, [countdown]);

    const showMsg = (text, isError = true) => {
        if (msgTimerRef.current) {
            clearTimeout(msgTimerRef.current);
            msgTimerRef.current = null;
        }
        setMessage({ text, isError });
        if (isError) msgTimerRef.current = setTimeout(() => setMessage({ text: '', isError: false }), 6000);
    };

    // 1. 提交注册 (同时也用于重发)
    const handleRegister = async (e, isResend = false) => {
        if (e) e.preventDefault();
        if (loading) return;
        if (formData.password.length < 6) return showMsg('密码长度至少为 6 位');
        if (formData.password !== formData.confirmPassword) return showMsg('两次输入的密码不一致，请重新确认');
        if(!consent||!transferConsent)return showMsg('请阅读并勾选两项协议确认');
        setLoading(true);
        setMessage({ text: '', isError: false });

        try {
            await api.register(formData.username, formData.password, formData.email, consent, transferConsent);
            if (!isResend) setStep(2);
            setCountdown(60); // 开启 60 秒重发倒计时
            showMsg(isResend ? "验证码已重新发送" : "验证码已发送至您的邮箱", false);
        } catch (err) {
            showMsg(err.message);
        } finally {
            setLoading(false);
        }
    };

    // 2. 验证激活
    const handleVerify = async (e) => {
        e.preventDefault();
        // React 状态更新可能尚未完成，使用 ref 同步锁拦截同一时刻的重复提交。
        if (verifyInFlightRef.current || verificationCompleteRef.current) return;
        if (formData.code.length !== 6) return showMsg("请输入 6 位验证码");

        verifyInFlightRef.current = true;
        setShowLoginAfterVerifyHint(false);
        setLoading(true);
        try {
            await api.verifyEmail(formData.email, formData.code);
            verificationCompleteRef.current = true;
            showMsg("🎉 账号激活成功！正在为您跳转...", false);
            if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
            redirectTimerRef.current = setTimeout(() => { window.location.hash = "/"; }, 2000);
        } catch (err) {
            // 验证请求可能已在服务端成功，但响应丢失或被重复提交覆盖。
            // 对验证码无效/过期/频率限制提示登录兜底，同时保留重新获取验证码的路径。
            if (err.status === 400 || err.status === 429) {
                setShowLoginAfterVerifyHint(true);
                showMsg("验证码未能再次确认。如果你刚才已经成功验证（例如重复提交），账号可能已经激活，请直接登录；如果仍无法登录，再重新获取验证码。", false);
            } else {
                showMsg(err.message);
            }
        } finally {
            verifyInFlightRef.current = false;
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title={step === 1 ? '创建账号' : '验证您的邮箱'}
            description={step === 2 ? `验证码已发送至 ${formData.email}` : undefined}
            icon={step === 1 ? UserPlus : Mail}
            wideForm={step === 1}
            footerAccount={false}
            back={step === 2
                ? { label: '返回修改注册信息', onClick: () => setStep(1) }
                : { label: '返回登录页', onClick: () => { window.location.hash = '/?login=1'; } }}
            progress={<AuthSteps steps={['填写账号信息', '验证邮箱']} current={step} />}
        >
                {message.text && (
                    <div role={message.isError ? 'alert' : 'status'} className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm animate-in zoom-in-95 duration-200 ${
                        message.isError ? 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/60' : 'bg-green-50 text-green-800 border border-green-200 dark:bg-green-950/30 dark:text-green-200 dark:border-green-900/60'
                    }`}>
                        {message.isError ? <XCircle className="shrink-0" size={18} /> : <CheckCircle2 className="shrink-0" size={18} />}
                        <span className="flex-1 break-all leading-relaxed">{message.text}</span>
                    </div>
                )}

                {showLoginAfterVerifyHint && step === 2 && (
                    <button
                        type="button"
                        onClick={() => { window.location.hash = '/?login=1'; }}
                        className={buttonClasses('primary', 'lg', 'w-full mb-5')}
                    >
                        已完成验证？直接前往登录
                    </button>
                )}

                {step === 1 ? (
                    <form onSubmit={(e) => handleRegister(e, false)} className="space-y-5">
                        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="min-w-0 space-y-1">
                            <label htmlFor="register-username" className="text-[0.8125rem] font-medium text-slate-600 ml-1 dark:text-slate-400">用户名 *</label>
                            <input id="register-username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="设置用户名" required className={INPUT_CLASS} value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <label htmlFor="register-email" className="text-[0.8125rem] font-medium text-slate-600 ml-1 dark:text-slate-400">电子邮箱 *</label>
                            <input id="register-email" type="email" autoComplete="email" placeholder="接收激活邮件" required className={INPUT_CLASS} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <label htmlFor="register-password" className="text-[0.8125rem] font-medium text-slate-600 ml-1 dark:text-slate-400">密码 *</label>
                            <input id="register-password" type="password" autoComplete="new-password" minLength={6} placeholder="至少6位密码" required className={'qbank-password-hidden ' + INPUT_CLASS} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <label htmlFor="register-confirm-password" className="text-[0.8125rem] font-medium text-slate-600 ml-1 dark:text-slate-400">确认密码 *</label>
                            <input id="register-confirm-password" type="password" autoComplete="new-password" minLength={6} placeholder="再次输入密码" required aria-invalid={!!formData.confirmPassword&&formData.password!==formData.confirmPassword} aria-describedby={formData.confirmPassword&&formData.password!==formData.confirmPassword?'register-password-mismatch':undefined} className={'qbank-password-hidden ' + INPUT_CLASS} value={formData.confirmPassword} onChange={e => setFormData({...formData, confirmPassword: e.target.value})} />
                            {formData.confirmPassword&&formData.password!==formData.confirmPassword&&<p id="register-password-mismatch" role="status" className="text-xs text-red-600 ml-1 dark:text-red-400">两次输入的密码不一致</p>}
                        </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-950/40">
                            <ConsentFields consent={consent} setConsent={setConsent} transferConsent={transferConsent} setTransferConsent={setTransferConsent}/>
                        </div>
                        <button disabled={loading||!consent||!transferConsent||!formData.confirmPassword||formData.password!==formData.confirmPassword} className={buttonClasses('primary', 'lg', 'w-full')}>
                            {loading ? <Loader2 className="animate-spin" size={20} /> : '注册并发送验证码'}
                        </button>
                        <a href="#/?login=1" className="mt-4 block rounded-lg py-2 text-center text-sm font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300">
                            已有账号？ <span className="underline underline-offset-2">返回登录</span>
                        </a>
                    </form>
                ) : (
                    <form onSubmit={handleVerify} className="space-y-6">
                        <div className="space-y-3">
                            <label htmlFor="register-code" className="block text-[0.8125rem] font-medium text-slate-600 text-center dark:text-slate-400">请输入 6 位验证码</label>
                            <input id="register-code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} required className="h-16 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center text-3xl font-bold tracking-[0.75rem] text-slate-900 outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} />
                        </div>

                        <button disabled={loading} className={buttonClasses('primary', 'lg', 'w-full')}>
                            {loading ? <Loader2 className="animate-spin" size={20} /> : '验证并激活账号'}
                        </button>

                        <div className="space-y-4 pt-2">
                            <button
                                type="button"
                                disabled={loading || countdown > 0}
                                onClick={() => handleRegister(null, true)}
                                className="w-full flex items-center justify-center gap-2 text-sm text-blue-600 hover:text-blue-700 disabled:text-slate-400 transition-colors font-medium dark:text-blue-400 dark:hover:text-blue-300"
                            >
                                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                                {countdown > 0 ? `${countdown}秒后可重新发送` : '没有收到邮件？点击重发'}
                            </button>
                        </div>
                    </form>
                )}
        </AuthLayout>
    );
};

export default Register;
