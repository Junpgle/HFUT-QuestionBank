import { dispatchSiteFeedback } from './contribution-dispatch.js';
import { normalizeFeedbackReplies, parseStoredReplies, validateFeedbackInput } from '../../hfut-quiz_cf/src/utils/feedbackContract.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const send = (c, data, status = 200) => {
  c.header('Cache-Control', 'no-store');
  return c.json(data, status);
};

class BodyError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function readBody(c, max = 16000) {
  const length = Number(c.req.header('Content-Length') || 0);
  if (length > max) throw new BodyError('请求体过大', 413);
  const raw = await c.req.text();
  if (encoder.encode(raw).length > max) throw new BodyError('请求体过大', 413);
  try {
    return JSON.parse(raw);
  } catch {
    throw new BodyError('无效请求体', 400);
  }
}

async function isJob(c) {
  const secret = c.env.QBANK_CORRECTION_SECRET;
  const provided = c.req.header('Authorization') || '';
  if (typeof secret !== 'string' || secret.length < 32 || !provided.startsWith('Bearer ') || provided.length > 4096) return false;
  const digest = async x => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(x)));
  const [a, b] = await Promise.all([digest(secret), digest(provided.slice(7))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const jobFields = 'id,type,title,description,steps,page_path,environment,contributor,status,batch_key,issue_number,reply_count,latest_reply_at,created_at';
const ownerFields = 'id,type,title,contributor,status,issue_number,reply_count,latest_reply_at,replies_json,created_at,updated_at';

export function registerFeedbackRoutes(app, { dispatch = dispatchSiteFeedback } = {}) {
  app.post('/api/feedback', async c => {
    const uid = c.get('user')?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send(c, { error: '请先登录后再提交反馈' }, 401);
    try {
      const b = await readBody(c);
      const v = validateFeedbackInput(b);
      if (!v) return send(c, { error: '请填写有效的反馈内容并勾选公开确认；不得包含链接、手机号、@提及或 HTML' }, 400);
      const id = crypto.randomUUID();
      const r = await c.env.DB.prepare(
        "INSERT INTO SiteFeedback(id,user_id,type,title,description,steps,page_path,environment,contributor) " +
        "SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM SiteFeedback WHERE user_id=? AND created_at>datetime('now','-1 day'))<5 " +
        "AND NOT EXISTS(SELECT 1 FROM SiteFeedback WHERE user_id=? AND title=? AND status IN ('pending','processing'))"
      ).bind(id, uid, v.type, v.title, v.description, v.steps, v.pagePath, v.environment, v.contributor, uid, uid, v.title).run();
      if (r.meta.changes !== 1) {
        return send(c, { error: '已有相同标题的待处理反馈，或今日提交次数已达上限（5 条）' }, 409);
      }
      let issueTrigger = 'manual';
      try {
        issueTrigger = await dispatch(c.env);
      } catch {
        // 已持久化，通知失败不撤销反馈，由定时工作流兜底处理。
      }
      return send(c, { success: true, id, issueTrigger }, 201);
    } catch (err) {
      if (err instanceof BodyError) return send(c, { error: err.message }, err.status);
      return send(c, { error: '暂时无法提交反馈，请稍后重试' }, 503);
    }
  });

  app.get('/api/feedback', async c => {
    const uid = c.get('user')?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send(c, { error: '请先登录' }, 401);
    try {
      const r = await c.env.DB.prepare('SELECT ' + ownerFields + ' FROM SiteFeedback WHERE user_id=? ORDER BY created_at DESC LIMIT 50').bind(uid).all();
      const items = (r.results || []).map(({ replies_json, ...row }) => ({
        ...row,
        replies: parseStoredReplies(replies_json),
      }));
      return send(c, { items });
    } catch {
      return send(c, { error: '暂时无法读取反馈记录' }, 503);
    }
  });

  app.post('/api/feedback/cancel', async c => {
    const uid = c.get('user')?.id;
    if (!Number.isSafeInteger(uid) || uid <= 0) return send(c, { error: '请先登录' }, 401);
    try {
      const b = await readBody(c, 1000);
      if (!uuid.test(b?.id || '')) return send(c, { error: '无效记录' }, 400);
      const r = await c.env.DB.prepare("UPDATE SiteFeedback SET status='cancelled',updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND status='pending'").bind(b.id, uid).run();
      return r.meta.changes === 1
        ? send(c, { success: true })
        : send(c, { error: '反馈已进入处理或不属于当前账号，无法撤回' }, 409);
    } catch (err) {
      if (err instanceof BodyError) return send(c, { error: err.message }, err.status);
      return send(c, { error: '撤回未确认' }, 503);
    }
  });

  // 独立机器凭据；不接受普通登录 JWT。绝不暴露 user_id 或邮箱。
  app.get('/api/feedback-jobs', async c => {
    if (!await isJob(c)) return send(c, { error: 'Unauthorized' }, 401);
    try {
      const processing = await c.env.DB.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE status='processing' ORDER BY created_at LIMIT 50").all();
      const open = await c.env.DB.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE status='open' ORDER BY created_at LIMIT 200").all();
      const pending = await c.env.DB.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE status='pending' ORDER BY created_at LIMIT 20").all();
      const processingRows = processing.results || [];
      const openRows = open.results || [];
      const pendingRows = pending.results || [];
      return send(c, {
        hasPending: pendingRows.length > 0 || processingRows.length > 0,
        items: [...processingRows, ...openRows, ...pendingRows],
      });
    } catch {
      return send(c, { error: 'Queue unavailable' }, 503);
    }
  });

  app.post('/api/feedback-jobs', async c => {
    if (!await isJob(c)) return send(c, { error: 'Unauthorized' }, 401);
    try {
      const b = await readBody(c, 32000);
      const db = c.env.DB;
      if (b?.action === 'sync_issue') {
        const id = b?.id;
        const issueNumber = b?.issueNumber;
        const state = b?.state;
        const replies = normalizeFeedbackReplies(b?.replies);
        if (
          !uuid.test(id || '') ||
          !Number.isSafeInteger(issueNumber) ||
          issueNumber <= 0 ||
          !['open', 'closed'].includes(state) ||
          replies === null
        ) {
          return send(c, { error: 'Invalid sync_issue payload' }, 400);
        }
        const replyCount = replies.length;
        let latestReplyAt = null;
        for (const reply of replies) {
          const ts = reply.updatedAt || reply.createdAt || null;
          if (ts && (!latestReplyAt || String(ts).localeCompare(String(latestReplyAt)) > 0)) {
            latestReplyAt = ts;
          }
        }
        const r = await db.prepare(
          "UPDATE SiteFeedback SET status=?,issue_number=COALESCE(issue_number,?),replies_json=?,reply_count=?,latest_reply_at=?,updated_at=CURRENT_TIMESTAMP " +
          "WHERE id=? AND status IN ('processing','open','closed') AND (issue_number IS NULL OR issue_number=?)"
        ).bind(state, issueNumber, JSON.stringify(replies), replyCount, latestReplyAt, id, issueNumber).run();
        return send(c, { success: true, updated: r.meta.changes === 1 });
      }
      const ids = b?.ids;
      if (!Array.isArray(ids) || !ids.length || ids.length > 20 || ids.some(id => !uuid.test(id))) {
        return send(c, { error: 'Invalid IDs' }, 400);
      }
      if (b.action === 'claim' && uuid.test(b.batch || '')) {
        await db.batch(ids.map(id => db.prepare(
          "UPDATE SiteFeedback SET status='processing',batch_key=?,updated_at=CURRENT_TIMESTAMP " +
          "WHERE id=? AND status='pending' AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=SiteFeedback.user_id AND w.resumed_at IS NULL)"
        ).bind(b.batch, id)));
        const r = await db.prepare("SELECT " + jobFields + " FROM SiteFeedback WHERE batch_key=? AND status='processing' ORDER BY created_at").bind(b.batch).all();
        return send(c, { items: r.results || [] });
      }
      if (b.action === 'check' && uuid.test(b.batch || '')) {
        const r = await db.prepare(
          "SELECT id FROM SiteFeedback WHERE batch_key=? AND status='processing' " +
          "AND NOT EXISTS(SELECT 1 FROM AccountPrivacyWithdrawals w WHERE w.user_id=SiteFeedback.user_id AND w.resumed_at IS NULL)"
        ).bind(b.batch).all();
        return send(c, { active: (r.results || []).map(x => x.id) });
      }
      if (
        b.action === 'status' &&
        ['open', 'closed', 'failed'].includes(b.status) &&
        (b.status !== 'open' || (Number.isSafeInteger(b.issueNumber) && b.issueNumber > 0)) &&
        (b.issueNumber === undefined || b.issueNumber === null || (Number.isSafeInteger(b.issueNumber) && b.issueNumber > 0))
      ) {
        await db.batch(ids.map(id => db.prepare(
          "UPDATE SiteFeedback SET status=?,issue_number=COALESCE(?,issue_number),updated_at=CURRENT_TIMESTAMP " +
          "WHERE id=? AND status IN ('processing','open')"
        ).bind(b.status, b.issueNumber || null, id)));
        return send(c, { success: true });
      }
      return send(c, { error: 'Invalid action' }, 400);
    } catch (err) {
      if (err instanceof BodyError) return send(c, { error: err.message }, err.status);
      return send(c, { error: 'Queue update failed' }, 503);
    }
  });
}
