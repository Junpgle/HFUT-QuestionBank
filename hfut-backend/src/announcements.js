const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const httpsUrl = value => {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
};

export function parseAnnouncements(raw, now = Date.now()) {
  if (raw == null || raw === '') return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('公告配置不是有效 JSON');
  }
  if (!Array.isArray(parsed)) throw new Error('公告配置必须是 JSON 数组');

  const seen = new Set();
  return parsed.flatMap(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || item.enabled === false) return [];
    const id = text(item.id, 80);
    const title = text(item.title, 160);
    const content = text(item.content, 6000);
    const placement = item.placement === 'modal' || item.placement === 'banner' ? item.placement : null;
    if (!id || !title || !content || !placement || seen.has(id)) return [];

    const startAt = item.startAt == null || item.startAt === '' ? null : Date.parse(item.startAt);
    const endAt = item.endAt == null || item.endAt === '' ? null : Date.parse(item.endAt);
    if ((startAt !== null && (!Number.isFinite(startAt) || now < startAt)) ||
        (endAt !== null && (!Number.isFinite(endAt) || now >= endAt))) return [];

    seen.add(id);
    const level = ['info', 'warning', 'urgent'].includes(item.level) ? item.level : 'warning';
    const priority = Number(item.priority);
    const footerLinkUrl = httpsUrl(item.footerLinkUrl);
    return [{
      id,
      title,
      content,
      emphasis: text(item.emphasis, 2000),
      level,
      placement,
      courseId: text(item.courseId, 100) || null,
      dateLabel: text(item.dateLabel, 80),
      footerText: text(item.footerText, 500),
      footerLinkText: footerLinkUrl ? text(item.footerLinkText, 100) : '',
      footerLinkUrl,
      showHanziChanges: item.showHanziChanges === true,
      rememberDismissal: item.rememberDismissal !== false,
      priority: Number.isFinite(priority) ? Math.max(-1000, Math.min(1000, priority)) : 0,
      startAt: item.startAt == null || item.startAt === '' ? null : String(item.startAt),
      endAt: item.endAt == null || item.endAt === '' ? null : String(item.endAt)
    }];
  }).sort((a, b) => b.priority - a.priority);
}

export function registerAnnouncementRoutes(app) {
  app.get('/api/announcements', async c => {
    try {
      const row = await c.env.DB.prepare(
        "SELECT value, updated_at FROM SystemConfig WHERE key = ?"
      ).bind('announcements').first();
      const announcements = parseAnnouncements(row?.value, Date.now());
      c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
      return c.json({
        success: true,
        announcements,
        updatedAt: row?.updated_at || null
      });
    } catch (error) {
      console.error('[Announcements Error]', error?.message || error);
      c.header('Cache-Control', 'no-store');
      return c.json({ success: false, error: '公告服务暂不可用' }, 503);
    }
  });
}
