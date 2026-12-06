import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { Button } from './ui/Button.jsx';
import { ICON_BUTTON } from './ui/styles.js';
import { EXAM_REMINDER_SEEN_KEY } from './examReminder.js';

export function ExamUpdateReminder({ open, onClose }) {
    const [dontShowAgain, setDontShowAgain] = useState(false);
    const panelRef = useRef(null);
    const finish = () => {
        if (dontShowAgain) {
            try { localStorage.setItem(EXAM_REMINDER_SEEN_KEY, '1'); } catch { /* 存储不可用时只关掉本次 */ }
        }
        onClose?.();
    };
    // Esc 关闭；打开时把焦点放进弹窗。
    useEffect(() => {
        if (!open) return undefined;
        const onKey = event => {
            if (event.key === 'Escape') { event.preventDefault(); finish(); }
        };
        window.addEventListener('keydown', onKey);
        panelRef.current?.focus();
        return () => window.removeEventListener('keydown', onKey);
    });
    if (!open) return null;
    return (
        <div className="qbank-modal-backdrop fixed inset-0 z-[150] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4 dark:bg-black/70" onClick={finish}>
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="exam-update-reminder-title"
                tabIndex={-1}
                onClick={event => event.stopPropagation()}
                className="qbank-modal-panel flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-t-card border border-slate-200/90 bg-white p-5 pb-[max(1.25rem,var(--qbank-safe-bottom))] shadow-pop outline-none sm:max-w-lg sm:rounded-card sm:p-6 dark:border-slate-800 dark:bg-slate-900"
            >
                <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                        <AlertTriangle size={22} aria-hidden="true"/>
                    </span>
                    <h2 id="exam-update-reminder-title" className="min-w-0 flex-1 pt-1.5 text-[17px] font-semibold leading-6 text-slate-950 dark:text-slate-50">
                        考前重要提醒｜务必核对学习通最新题库
                    </h2>
                    <button type="button" aria-label="关闭考前提醒" onClick={finish} className={ICON_BUTTON + ' -mr-2 -mt-2'}>
                        <X size={18} aria-hidden="true"/>
                    </button>
                </div>
                <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    <p>
                        老师可能会在考试前临时更新学习通题库，而且不一定会提前发布通知。请所有同学务必在正式考试前，重新打开学习通，检查并完整刷一遍老师发布的最新题库！
                    </p>
                    <p className="rounded-xl bg-rose-50 px-4 py-3 font-semibold text-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                        不要只依赖本站题库或之前保存的旧版题目。站长本人已经被坑过一次，请大家引以为戒，千万不要大意。
                    </p>
                </div>
                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex cursor-pointer items-center gap-2 self-start text-[13px] text-slate-600 sm:self-auto dark:text-slate-400">
                        <input type="checkbox" checked={dontShowAgain} onChange={event => setDontShowAgain(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"/>
                        进入后不再自动弹出
                    </label>
                    <Button variant="primary" onClick={finish} className="w-full sm:w-auto">
                        <Check size={16} aria-hidden="true"/>我知道了
                    </Button>
                </div>
            </div>
        </div>
    );
}
