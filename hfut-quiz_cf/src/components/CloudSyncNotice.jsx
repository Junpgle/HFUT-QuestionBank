import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CloudOff, X } from 'lucide-react';
import { Banner } from './ui/Banner.jsx';
import { IconButton } from './ui/Button.jsx';
import { buttonClasses } from './ui/styles.js';

const seenKey = userId => `qbank_cloud_sync_notice_seen_v1:${String(userId)}`;

export function CloudSyncNotice({ user }) {
  const userId = user?.id;
  const shouldOffer = !!userId && user?.privacy?.accepted === true && user?.privacy?.cloudSync !== true;
  const [visible, setVisible] = useState(false);
  const initializedKeyRef = useRef('');

  useEffect(() => {
    if (!shouldOffer || !userId) {
      setVisible(false);
      return;
    }

    const key = seenKey(userId);
    // React StrictMode may replay effects; only process each account once per mount.
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    let alreadySeen = false;
    try {
      alreadySeen = window.localStorage.getItem(key) === '1';
    } catch {
      // If storage is unavailable, show the notice for this visit.
    }

    setVisible(!alreadySeen);
    if (!alreadySeen) {
      try {
        window.localStorage.setItem(key, '1');
      } catch {
        // The notice remains dismissible for the current view.
      }
    }
  }, [userId, shouldOffer]);

  if (!shouldOffer || !visible) return null;

  return (
    <Banner
      role="status"
      aria-labelledby="cloud-sync-notice-title"
      tone="info"
      icon={CloudOff}
      className="lg:col-span-12"
      actions={
        <IconButton
          label="关闭云同步提示"
          onClick={() => setVisible(false)}
          className="-mr-2 -mt-1 h-9 w-9 text-sky-800/70 hover:bg-sky-100 hover:text-sky-950 dark:text-sky-200/70 dark:hover:bg-sky-900/60 dark:hover:text-white [@media(pointer:coarse)]:h-10 [@media(pointer:coarse)]:w-10"
        >
          <X size={17} aria-hidden="true" />
        </IconButton>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="cloud-sync-notice-title" className="text-[0.9375rem] font-semibold leading-snug">
          云同步尚未开启
        </h2>
        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-900/60 dark:text-sky-300">
          仅本地学习
        </span>
      </div>
      <p>
        当前账号的学习记录仅保存在这台设备，手机刷题后，平板不会自动同步进度。若要在不同设备间接续学习，请前往「账号与数据」，打开「管理授权」并选择「启用云同步」。
      </p>
      <a href="#/account" className={buttonClasses('primary', 'sm')}>
        前往开启云同步
        <ArrowRight size={14} aria-hidden="true" />
      </a>
    </Banner>
  );
}
