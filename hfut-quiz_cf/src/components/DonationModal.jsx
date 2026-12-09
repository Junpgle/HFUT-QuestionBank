import { createContext, useContext, useEffect, useState } from 'react';
import { Coffee, Heart, QrCode, X } from 'lucide-react';

// 通过根布局统一管理弹窗，页脚和「关于 Qbank」页面共用同一个入口。
export const DonationContext = createContext(() => {});

export function useDonation() {
  return useContext(DonationContext);
}

// 收款码由维护者提供后放入 public/donation/，未配置时不会展示伪造或示例二维码。
const DONATION_QR_CODES = {
  wechat: null, // public/donation/wechat-pay.png
  alipay: null, // public/donation/alipay.png
};

const PAYMENT_METHODS = [
  { id: 'wechat', label: '微信支付', shortLabel: '微信', icon: '微', qrCode: DONATION_QR_CODES.wechat },
  { id: 'alipay', label: '支付宝', shortLabel: '支付宝', icon: '支', qrCode: DONATION_QR_CODES.alipay },
];

function DonationQrCode({ method }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [method.id]);

  return (
    <div className="flex min-h-[17rem] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
      {method.qrCode && !imageFailed ? (
        <img
          src={method.qrCode}
          alt={method.label + '收款二维码'}
          className="h-64 w-64 max-w-full rounded-xl bg-white object-contain p-2 shadow-sm"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="flex max-w-xs flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm dark:bg-slate-900 dark:text-slate-500">
            <QrCode size={30} aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-bold text-slate-700 dark:text-slate-200">收款码准备中</p>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {method.label}收款码尚未配置，暂时无法扫码支持。
          </p>
        </div>
      )}
    </div>
  );
}

export function DonationModal({ open, onClose }) {
  const [activeMethod, setActiveMethod] = useState('wechat');

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selectedMethod = PAYMENT_METHODS.find(item => item.id === activeMethod) || PAYMENT_METHODS[0];

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="donation-dialog-title"
        className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
              <Coffee size={22} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="donation-dialog-title" className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-slate-50">请开发者喝杯咖啡</h2>
              <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">喜欢 Qbank 的话，欢迎自愿支持项目维护。</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭捐款窗口"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="选择支付方式">
            {PAYMENT_METHODS.map(method => (
              <button
                key={method.id}
                type="button"
                role="tab"
                aria-selected={activeMethod === method.id}
                onClick={() => setActiveMethod(method.id)}
                className={'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ' + (activeMethod === method.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100')}
              >
                <span className={'flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-extrabold ' + (method.id === 'wechat' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300')}>
                  {method.icon}
                </span>
                {method.label}
              </button>
            ))}
          </div>

          <DonationQrCode method={selectedMethod} />

          <div className="rounded-2xl bg-amber-50/80 px-4 py-3 dark:bg-amber-500/10">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
              <Heart size={15} aria-hidden="true" />
              一份心意，一份鼓励
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
              <span className="rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/50">一杯咖啡 · ¥6</span>
              <span className="rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/50">一份甜点 · ¥12</span>
              <span className="rounded-lg bg-white/80 px-2.5 py-1.5 dark:bg-slate-900/50">多一份鼓励 · ¥18</span>
            </div>
          </div>

          <p className="text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
            扫码后可自行输入金额。完全自愿，不影响任何功能；付款前请核对收款方信息。
          </p>
        </div>
      </section>
    </div>
  );
}
