import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, Cloud, Download, Maximize, RefreshCw, Smartphone, X } from 'lucide-react';
import { Button, IconButton } from './ui/Button.jsx';
import {
  dismissPwaInstall, getInstallMode, promptPwaInstall, shouldAutoOffer, subscribeInstallMode,
} from '../utils/pwaInstall.js';

const BENEFITS = [
  [Smartphone, '桌面快捷启动', '点击应用图标即可进入学习'],
  [Maximize, '独立应用体验', '没有浏览器地址栏，充分利用屏幕空间'],
  [RefreshCw, '自动更新', '无需手动下载新版本'],
  [Cloud, '学习进度云同步', '登录并启用云同步后即可跨设备学习'],
];
const GUIDES = {
  ios: ['在 Safari 中打开 Qbank。', '点击分享按钮，选择“添加到主屏幕”（可能需要下滑）。', '确认添加；如有“作为网页 App 打开”选项，请开启。'],
  mac: ['在支持网页 App 的 Safari（macOS Sonoma 或更新版本）中打开 Qbank。', '选择菜单栏“文件 → 添加到程序坞”，或通过分享菜单添加。', '确认添加后，从程序坞打开 Qbank。'],
  wechat: ['点击微信右上角的“···”。', '选择“在浏览器打开”，或复制链接到系统浏览器。', '在浏览器内打开 Qbank，再按安装提示操作。'],
  manual: ['打开浏览器菜单，查找“安装应用”“安装此网站”或“添加到主屏幕”。', '若找不到该选项，可尝试最新版 Chrome、Edge 或 Safari。', '已安装或浏览器不支持时，可能不会显示安装选项。'],
};

function hasOtherDialog(own) {
  return [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], dialog[open], .qbank-modal-backdrop')]
    .some(element => element !== own && !own?.contains(element) && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden');
}

export function PwaInstallGuide() {
  const mode = useSyncExternalStore(subscribeInstallMode, getInstallMode, getInstallMode);
  const [offer, setOffer] = useState(null);
  const [showSteps, setShowSteps] = useState(false);
  const [pending, setPending] = useState(false);
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const visible = Boolean(offer && mode !== 'none');
  useEffect(() => {
    const open = () => { setShowSteps(false); setOffer('manual'); };
    window.addEventListener('qbank:open-pwa-install', open);
    return () => window.removeEventListener('qbank:open-pwa-install', open);
  }, []);
  useEffect(() => {
    if (!shouldAutoOffer(mode) || offer === 'manual' || pending) return undefined;
    // Wait for route startup and higher-priority dialogs; retry after they close.
    const tick = () => {
      if (document.visibilityState !== 'visible' || hasOtherDialog(dialogRef.current)) {
        if (offer === 'auto') setOffer(null);
        return;
      }
      if (shouldAutoOffer(mode) && !offer) setOffer('auto');
    };
    const timer = window.setInterval(tick, offer ? 700 : 5000);
    return () => window.clearInterval(timer);
  }, [mode, offer, pending]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (visible && !dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [visible]);
  const close = () => {
    if (pending) return;
    dismissPwaInstall();
    setOffer(null);
    setShowSteps(false);
  };
  const install = async () => {
    if (mode !== 'native') { setShowSteps(true); return; }
    if (pending) return;
    setPending(true);
    const outcome = await promptPwaInstall();
    setPending(false);
    if (outcome === 'unavailable') setShowSteps(true);
    else { setOffer(null); setShowSteps(false); }
  };
  if (!visible) return null;
  const steps = GUIDES[mode] || GUIDES.manual;
  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={event => { event.preventDefault(); close(); }}
      className="qbank-modal-panel fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto overscroll-contain rounded-card border border-slate-200 bg-white p-5 text-slate-800 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:p-6">
      <header className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white"><BookOpen size={25} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-lg font-bold">将 Qbank 安装到设备</h2>
          <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">像普通 App 一样打开 Qbank，无需下载 APK。</p>
        </div>
        <IconButton label="关闭安装提示" onClick={close} disabled={pending}><X size={18} aria-hidden="true" /></IconButton>
      </header>
      {showSteps ? (
        <ol className="my-5 list-decimal space-y-2 rounded-xl bg-slate-50 py-3 pl-8 pr-3 text-sm leading-relaxed dark:bg-slate-800">
          {steps.map(step => <li key={step}>{step}</li>)}
        </ol>
      ) : (
        <div className="my-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          {BENEFITS.map(([Icon, title, hint]) => (
            <div key={title} className="flex items-center gap-3">
              <Icon size={20} className="shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <div><p className="text-sm font-semibold">{title}</p><p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p></div>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button variant="primary" className="w-full justify-center" disabled={pending} onClick={showSteps ? close : install}>
          <Download size={17} aria-hidden="true" />{showSteps ? '我知道了' : pending ? '正在打开安装…' : mode === 'native' ? '立即安装' : '查看安装方法'}
        </Button>
        {!showSteps && <Button variant="secondary" className="w-full justify-center" disabled={pending} onClick={close}>暂不安装</Button>}
      </div>
    </dialog>
  );
}
