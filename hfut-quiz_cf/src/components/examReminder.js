// 兼容旧版考前提醒的本地记录键。
export const EXAM_REMINDER_SEEN_KEY = 'qbank_exam_reminder_dismissed';
const ANNOUNCEMENT_DISMISSED_PREFIX = 'qbank_announcement_dismissed:';

export function isAnnouncementDismissed(announcement) {
  const id = String(announcement?.id || '');
  if (!id) return false;
  try {
    if (localStorage.getItem(ANNOUNCEMENT_DISMISSED_PREFIX + id) === '1') return true;
    // 老版本考前提醒已选择「不再自动弹出」的用户，不重复打扰。
    if (id === 'exam-update-check' && localStorage.getItem(EXAM_REMINDER_SEEN_KEY) === '1') return true;
  } catch {
    return false;
  }
  return false;
}

export function markAnnouncementDismissed(announcement) {
  const id = String(announcement?.id || '');
  if (!id) return;
  try {
    localStorage.setItem(ANNOUNCEMENT_DISMISSED_PREFIX + id, '1');
    if (id === 'exam-update-check') localStorage.setItem(EXAM_REMINDER_SEEN_KEY, '1');
  } catch {
    // 存储不可用时只关闭本次弹窗。
  }
}

export const shouldAutoShowExamReminder = () => {
  try { return localStorage.getItem(EXAM_REMINDER_SEEN_KEY) !== '1'; } catch { return true; }
};
