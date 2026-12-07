import { AlertCircle, ChevronLeft, LogIn } from 'lucide-react';
import { AuthLayout } from './layout/AuthLayout.jsx';
import { Button } from './ui/Button.jsx';
import { FIELD_LABEL, INPUT_CLASS } from './ui/styles.js';

const LINK = 'inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-center text-sm font-medium text-blue-700 hover:bg-blue-50 hover:text-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300';

// 登录卡片放在全局外壳里；onClose 用于从首页「去登录」进入后原路返回。
export function LoginScreen({ brushedCount, username, password, authLoading, authError, onUsernameChange, onPasswordChange, onSubmit, onClose }) {
  return (
    <AuthLayout title="欢迎回来" description="登录 Qbank，继续你的学习。" icon={LogIn} footerAccount={false} onHome={onClose}>
          {brushedCount > 0 && <p className="mb-5 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">本地已有 {brushedCount} 道题的学习记录</p>}

          <form onSubmit={onSubmit} className="space-y-4 md:space-y-5">
            <div>
              <label htmlFor="login-username" className={FIELD_LABEL}>用户名或邮箱</label>
              <input id="login-username" type="text" required placeholder="请输入用户名或邮箱" autoComplete="username" autoCapitalize="none" spellCheck={false} className={INPUT_CLASS} value={username} onChange={(e) => onUsernameChange(e.target.value)} />
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <label htmlFor="login-password" className="text-[13px] font-medium text-slate-600 dark:text-slate-400">密码</label>
                <a href="#/reset-password" className="rounded text-xs font-medium text-blue-700 hover:underline focus-visible:outline focus-visible:outline-blue-500 dark:text-blue-400">忘记密码？</a>
              </div>
              <input id="login-password" type="password" required placeholder="请输入密码" autoComplete="current-password" className={INPUT_CLASS} value={password} onChange={(e) => onPasswordChange(e.target.value)} />
            </div>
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

          <div className="mt-6 flex flex-wrap items-center justify-center gap-1 border-t border-slate-200 pt-4 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
            还没有账号？
            <a href="#/register" className={LINK}>注册新账号</a>
          </div>

          {onClose && (
            <Button variant="ghost" className="mt-4 w-full" onClick={onClose}>
              <ChevronLeft size={16} aria-hidden="true" />
              返回
            </Button>
          )}
    </AuthLayout>
  );
}
