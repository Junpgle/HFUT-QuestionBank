import { useEffect, useState } from 'react';
import { ArrowRight, CloudOff, X } from 'lucide-react';

const dismissedKey = userId => `qbank_cloud_sync_notice_dismissed_v1:${String(userId)}`;

export function CloudSyncNotice({ user }) {
  const userId = user?.id;
  const shouldOffer = !!userId && user?.privacy?.accepted === true && user?.privacy?.cloudSync !== true;
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!shouldOffer || !userId) {
      setDismissed(false);
      return;
    }

    try {
      setDismissed(window.localStorage.getItem(dismissedKey(userId)) === '1');
    } catch {
      setDismissed(false);
    }
  }, [userId, shouldOffer]);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(dismissedKey(userId), '1');
    } catch {
      // The notice can still be dismissed for the current view if storage is unavailable.
    }
  };

  if (!shouldOffer || dismissed) return null;

  return (
    <section
      role="status"
      aria-labelledby="cloud-sync-notice-title"
      className="lg:col-span-12 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 sm:p-5 dark:border-sky-900/60 dark:bg-sky-950/20"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
          <CloudOff size={19} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="cloud-sync-notice-title" className="text-sm font-bold text-sky-950 dark:text-sky-100">
              云同步尚未开启
            </h2>
            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/60 dark:text-sky-300">
              仅本地学习
            </span>
          </div>
          <p className="text-sm leading-6 text-sky-900/90 dark:text-sky-100/90">
            当前账号的学习记录仅保存在这台设备，手机刷题后，平板不会自动同步进度。若要在不同设备间接续学习，请前往「账号与数据」，打开「管理授权」并选择「启用云同步」。
          </p>
          <a
            href="#/account"
            onClick={dismiss}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            前往开启云同步
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="关闭云同步提示"
          title="关闭提示"
          className="shrink-0 rounded-lg p-2 text-sky-800/70 transition-colors hover:bg-sky-100 hover:text-sky-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-sky-200/70 dark:hover:bg-sky-900/60 dark:hover:text-white"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
