import { AlertCircle, CheckCircle, DownloadCloud, Loader2, Search } from 'lucide-react';
import { FullscreenButton } from './FullscreenButton';
import { FeatureGuide, useFeatureGuide } from './FeatureGuide.jsx';
import { ThemeToggleButton } from './ui/Button.jsx';
import { ICON_BUTTON, cn } from './ui/styles.js';

function SyncStatus({ syncMsg, syncStatus }) {
  const busy = syncStatus === 'uploading' || syncStatus === 'downloading';
  const Icon = syncStatus === 'success' ? CheckCircle
    : syncStatus === 'error' ? AlertCircle
      : syncStatus === 'uploading' ? Loader2
        : syncStatus === 'downloading' ? DownloadCloud : null;
  return (
    <span
      aria-live="polite"
      className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
    >
      {Icon && (
        <Icon
          size={14}
          aria-hidden="true"
          className={cn(
            'shrink-0',
            syncStatus === 'uploading' && 'animate-spin',
            syncStatus === 'success' && 'text-green-600 dark:text-green-400',
            syncStatus === 'error' && 'text-red-500 dark:text-red-400',
            busy && 'text-blue-500 dark:text-blue-400',
          )}
        />
      )}
      <span className="truncate">{syncMsg}</span>
    </span>
  );
}

// 课程主页导航栏右侧操作区：沿用原页头的同步状态、主题、全屏与搜索。
export function DashboardNavActions({ syncMsg, syncStatus, themeMode, setThemeMode, currentUser, onToggleSearch }) {
  const searchGuide = useFeatureGuide('search', currentUser?.id, { autoShow: true });
  const toggleSearch = () => {
    searchGuide.dismiss();
    onToggleSearch?.();
  };
  return (
    <>
      {syncMsg && (
        <span className="hidden sm:inline-flex">
          <SyncStatus syncMsg={syncMsg} syncStatus={syncStatus} />
        </span>
      )}
      <ThemeToggleButton mode={themeMode} onChange={setThemeMode} />
      <FullscreenButton className={ICON_BUTTON} size={18} />
      <div className="relative">
        <button type="button" aria-label="搜索题目" title="搜索题目" onClick={toggleSearch} className={ICON_BUTTON}>
          <Search size={18} aria-hidden="true" />
        </button>
        <FeatureGuide
          visible={searchGuide.visible}
          placement="bottom-end"
          title="找题不用翻，试试搜索！"
          description="支持搜索题干、选项和解析，也可按章节、题型、作答状态和收藏筛选。"
          actionLabel="立即试试"
          onAction={toggleSearch}
          onDismiss={searchGuide.dismiss}
          testId="guide-search"
        />
      </div>
    </>
  );
}

// 页头原有的欢迎语、贡献者与版本号，改为内容区顶部的一行说明；手机上同步状态也放在这里。
export function DashboardMeta({ className = '', user, contributor, appVersion, syncMsg, syncStatus }) {
  const displayName = user?.username || '游客';
  return (
    <div className={'flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-600 dark:text-slate-400 ' + className}>
      <span>欢迎, {displayName}</span>
      {contributor && <span>贡献者：{contributor}</span>}
      {appVersion && (
        <span title={`当前版本 v${appVersion}`} className="rounded-md bg-slate-900/[.06] px-1.5 py-0.5 font-mono text-xs font-medium dark:bg-white/10">
          v{appVersion}
        </span>
      )}
      {syncMsg && (
        <span className="sm:hidden">
          <SyncStatus syncMsg={syncMsg} syncStatus={syncStatus} />
        </span>
      )}
    </div>
  );
}
