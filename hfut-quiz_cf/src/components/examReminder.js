// 考前提醒的本地记录：用户勾选「进入后不再自动弹出」后不再打扰。
export const EXAM_REMINDER_SEEN_KEY = 'qbank_exam_reminder_dismissed';

// 是否需要在进入首页时自动弹出。
export const shouldAutoShowExamReminder = () => {
    try { return localStorage.getItem(EXAM_REMINDER_SEEN_KEY) !== '1'; } catch { return true; }
};
