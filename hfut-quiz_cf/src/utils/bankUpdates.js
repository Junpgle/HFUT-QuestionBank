export function sortBanksByUpdatedAt(subjects, updateTimes = {}) {
  return subjects
    .map((subject, index) => {
      const timestamps = [subject.file, subject.supplement?.file]
        .filter(Boolean)
        .map(file => updateTimes[file])
        .filter(value => Number.isFinite(value));
      return {
        subject,
        index,
        bankUpdatedAt: timestamps.length ? Math.max(...timestamps) : null,
      };
    })
    .sort((a, b) => {
      const timeA = a.bankUpdatedAt ?? Number.NEGATIVE_INFINITY;
      const timeB = b.bankUpdatedAt ?? Number.NEGATIVE_INFINITY;
      return timeB - timeA || a.index - b.index;
    })
    .map(({ subject, bankUpdatedAt }) => ({ ...subject, bankUpdatedAt }));
}

export function getBankUpdateLabel(timestamp, now = new Date()) {
  if (!Number.isFinite(timestamp)) return null;
  const updated = new Date(timestamp * 1000);
  if (Number.isNaN(updated.getTime()) || !(now instanceof Date) || Number.isNaN(now.getTime())) return null;
  const dayNumber = date => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const daysAgo = dayNumber(now) - dayNumber(updated);
  if (daysAgo === 0) return '今天更新';
  if (daysAgo === 1) return '昨天更新';
  if (daysAgo === 2) return '前天更新';
  return null;
}
