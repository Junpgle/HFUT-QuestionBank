import { AlertTriangle } from 'lucide-react';

export function ExamUpdateReminder({ className = '' }) {
    return (
        <section
            role="alert"
            aria-labelledby="exam-update-reminder-title"
            className={`w-full rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-4 text-left shadow-sm sm:p-5 dark:border-rose-900/70 dark:bg-rose-950/35 ${className}`}
        >
            <div className="flex items-start gap-3">
                <AlertTriangle size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div className="min-w-0 space-y-2">
                    <h2 id="exam-update-reminder-title" className="text-sm sm:text-base font-extrabold leading-snug text-rose-950 dark:text-rose-200">
                        考前重要提醒｜务必核对学习通最新题库
                    </h2>
                    <p className="text-sm leading-7 text-rose-900 dark:text-rose-100">
                        老师可能会在考试前临时更新学习通题库，而且不一定会提前发布通知。请所有同学务必在正式考试前，重新打开学习通，检查并完整刷一遍老师发布的最新题库！
                    </p>
                    <p className="text-xs sm:text-sm font-semibold leading-6 text-rose-800 dark:text-rose-200">
                        不要只依赖本站题库或之前保存的旧版题目。站长本人已经被坑过一次，请大家引以为戒，千万不要大意。
                    </p>
                </div>
            </div>
        </section>
    );
}
