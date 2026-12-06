import { AlertTriangle } from 'lucide-react';
import { Banner } from './ui/Banner.jsx';

export function ExamUpdateReminder({ className = '' }) {
    return (
        <Banner
            role="alert"
            aria-labelledby="exam-update-reminder-title"
            tone="warning"
            icon={AlertTriangle}
            className={className}
        >
            <h2 id="exam-update-reminder-title" className="text-[15px] font-semibold leading-snug">
                考前重要提醒｜务必核对学习通最新题库
            </h2>
            <p>
                老师可能会在考试前临时更新学习通题库，而且不一定会提前发布通知。请所有同学务必在正式考试前，重新打开学习通，检查并完整刷一遍老师发布的最新题库！
            </p>
            <p className="font-semibold">
                不要只依赖本站题库或之前保存的旧版题目。站长本人已经被坑过一次，请大家引以为戒，千万不要大意。
            </p>
        </Banner>
    );
}
