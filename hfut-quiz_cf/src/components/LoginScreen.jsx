import { AlertCircle, Brain, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from './layout/AppShell';
import { NavBar } from './layout/NavBar.jsx';
import { Button } from './ui/Button.jsx';
import { INPUT_CLASS } from './ui/styles.js';

const LINK = 'inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-center text-sm font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300';

// 登录卡片放在全局外壳里；onClose 用于从首页「去登录」进入后原路返回。
export function LoginScreen({ brushedCount, username, password, authLoading, authError, onUsernameChange, onPasswordChange, onSubmit, onClose }) {
  return (
    <AppShell nav={<NavBar />} footerAccount={false}>
      <main className="flex flex-1 items-center justify-center p-4 py-10">
        <section className="w-full max-w-md rounded-card border border-slate-200/90 bg-white p-6 shadow-card sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[1.1rem] bg-blue-600 text-white shadow-[0_8px_20px_rgb(37_99_235/0.26)] md:h-20 md:w-20">
              <Brain size={32} className="md:h-10 md:w-10" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-3xl dark:text-slate-50">HFUT 刷题系统</h1>
            <p className="mt-2 text-sm font-medium text-slate-600 md:text-base dark:text-slate-400">Pro 学习系统</p>
            {brushedCount > 0 && <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">本地缓存: {brushedCount} 题记录</p>}
          </div>

          <form onSubmit={onSubmit} className="space-y-4 md:space-y-5">
            <input type="text" required placeholder="用户名或邮箱" aria-label="用户名或邮箱" autoComplete="username" autoCapitalize="none" spellCheck={false} className={INPUT_CLASS} value={username} onChange={(e) => onUsernameChange(e.target.value)} />
            <input type="password" required placeholder="密码" aria-label="密码" autoComplete="current-password" className={INPUT_CLASS} value={password} onChange={(e) => onPasswordChange(e.target.value)} />
            {authError && (
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle size={16} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 break-words">{authError}</span>
              </div>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={authLoading}>
              {authLoading ? '登录中...' : '立即登录'}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-1 text-center">
            <a href="#/register" className={LINK}>
              没有账号？<span className="underline decoration-blue-300 decoration-2 underline-offset-2">去注册新账号</span>
              <ChevronRight size={14} aria-hidden="true" />
            </a>
            <a href="#/reset-password" className={LINK}>忘记密码？通过绑定邮箱找回或修改密码</a>
          </div>

          {onClose && (
            <Button variant="ghost" className="mt-4 w-full" onClick={onClose}>
              <ChevronLeft size={16} aria-hidden="true" />
              返回
            </Button>
          )}
        </section>
      </main>
    </AppShell>
  );
}
