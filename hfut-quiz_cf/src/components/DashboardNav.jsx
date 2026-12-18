import { useState } from 'react';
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
      data-nav-sync-status
      className="inline-flex h-8 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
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
export function DashboardNavActions({ syncMsg, syncStatus, currentUser, onToggleSearch }) {
  const searchGuide = useFeatureGuide('search', currentUser?.id, { autoShow: true });
  const [displaySync, setDisplaySync] = useState(() => ({ msg: syncMsg, status: syncStatus }));
  if (syncMsg && (syncMsg !== displaySync.msg || syncStatus !== displaySync.status)) {
    setDisplaySync({ msg: syncMsg, status: syncStatus });
  }
  const toggleSearch = (event) => {
    searchGuide.dismiss();
    onToggleSearch?.(event?.currentTarget || null);
  };
  return (
    <>
      <span
        data-nav-sync-slot
        data-open={syncMsg ? 'true' : 'false'}
        aria-hidden={!syncMsg || undefined}
        className="app-nav-sync-slot hidden min-[900px]:inline-grid"
      >
        <span className="min-w-0 overflow-hidden">
          {displaySync.msg && <SyncStatus syncMsg={displaySync.msg} syncStatus={displaySync.status} />}
        </span>
      </span>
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
          onAction={() => toggleSearch()}
          onDismiss={searchGuide.dismiss}
          testId="guide-search"
        />
      </div>
    </>
  );
}

// 题库内容区的贡献者与可选版本号；窄屏同步状态也在此展示。
export function DashboardMeta({ className = '', contributor, appVersion, syncMsg, syncStatus }) {
  const hasDesktopMeta = Boolean(contributor || appVersion);
  if (!hasDesktopMeta && !syncMsg) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-slate-600 dark:text-slate-400', !hasDesktopMeta && 'min-[900px]:hidden', className)}>
      {contributor && <span>贡献者：{contributor}</span>}
      {appVersion && (
        <span title={`当前版本 v${appVersion}`} className="rounded-md bg-slate-900/[.06] px-1.5 py-0.5 font-mono text-xs font-medium dark:bg-white/10">
          v{appVersion}
        </span>
      )}
      {syncMsg && (
        <span className="min-[900px]:hidden">
          <SyncStatus syncMsg={syncMsg} syncStatus={syncStatus} />
        </span>
      )}
    </div>
  );
}
