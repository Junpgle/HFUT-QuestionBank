import { FEEDBACK_TYPES, normalizeFeedbackReplies } from '../hfut-quiz_cf/src/utils/feedbackContract.js';

export const MAINTAINER_ASSOCIATIONS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const FEEDBACK_MARKER_PATTERN = /<!--\s*qbank-feedback-id:([a-f0-9-]{36})\s*-->/i;

const TYPE_PREFIX = Object.freeze({
  bug: '[问题反馈]',
  feature: '[功能建议]',
  other: '[站内反馈]',
});

const TYPE_LABEL = Object.freeze({
  bug: 'bug',
  feature: 'enhancement',
  other: 'feedback',
});

export function feedbackMarker(id) {
  return `<!-- qbank-feedback-id:${String(id || '').replace(/[^a-f0-9-]/gi, '')} -->`;
}

// 将所有用户文本缩进 4 格作为纯代码块渲染，防止 Markdown 链接、HTML 或 @提及被解析。
export function indentBlock(value) {
  return String(value ?? '')
    .split(/\r?\n/)
    .map(line => '    ' + line)
    .join('\n');
}

function safeInline(value) {
  return String(value ?? '').replace(/[`\r\n<>@]/g, '').trim();
}

export function formatFeedbackIssue(row) {
  const type = Object.hasOwn(TYPE_PREFIX, row?.type) ? row.type : 'other';
  const titleText = String(row?.title || '').replace(/[\r\n]+/g, ' ').trim();
  const title = `${TYPE_PREFIX[type]} ${titleText}`;
  const contributor = `\`${safeInline(row?.contributor || '匿名用户') || '匿名用户'}\``;
  const pagePath = safeInline(row?.page_path || '');
  const environment = String(row?.environment || '').trim();
  const steps = String(row?.steps || '').trim();

  const sections = [
    '## 站内公开反馈',
    '',
    '本 Issue 由 Qbank 站内反馈工作流自动创建，用户已主动确认公开。以下用户填写内容按纯文本代码块展示。',
    '',
    `- 反馈类型：${FEEDBACK_TYPES[type] || FEEDBACK_TYPES.other}`,
    `- 公开署名：${contributor}`,
    ...(pagePath ? [`- 提交页面：\`${pagePath}\``] : []),
    ...(environment ? [`- 运行环境：\`${safeInline(environment)}\``] : []),
    '',
    '### 详细说明',
    '',
    indentBlock(row?.description || ''),
  ];

  if (steps) {
    sections.push('', '### 复现步骤 / 预期结果', '', indentBlock(steps));
  }

  sections.push('', feedbackMarker(row?.id));

  return {
    title,
    body: sections.join('\n'),
    labels: ['site-feedback', TYPE_LABEL[type]],
  };
}

export function parseIssueNumberFromUrl(url) {
  const match = String(url || '').trim().match(/\/issues\/(\d+)(?:[/?#]|$)/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function extractFeedbackId(issueBody) {
  if (typeof issueBody !== 'string') return null;
  const match = issueBody.match(FEEDBACK_MARKER_PATTERN);
  return match ? match[1].toLowerCase() : null;
}

const FEEDBACK_BOT_LOGINS = new Set(['github-actions[bot]', 'app/github-actions', 'github-actions']);

export function isFeedbackBotAuthor(login) {
  return typeof login === 'string' && FEEDBACK_BOT_LOGINS.has(login.trim().toLowerCase());
}

export function latestReplyTimestamp(replies) {
  if (!Array.isArray(replies) || replies.length === 0) return null;
  let latest = null;
  for (const reply of replies) {
    const candidate = reply?.updatedAt || reply?.createdAt || null;
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    if (!latest || candidate > latest) latest = candidate;
  }
  return latest;
}

export function filterMaintainerReplies(comments) {
  if (!Array.isArray(comments)) return [];
  const filtered = comments
    .filter(c => (
      c &&
      typeof c === 'object' &&
      MAINTAINER_ASSOCIATIONS.has(c.author_association) &&
      c.user?.type !== 'Bot' &&
      typeof c.body === 'string' &&
      c.body.trim().length > 0 &&
      Number.isSafeInteger(Number(c.id)) &&
      Number(c.id) > 0 &&
      typeof c.created_at === 'string' &&
      c.created_at.trim().length > 0
    ))
    .sort((a, b) => {
      const cmp = String(a.created_at).localeCompare(String(b.created_at));
      return cmp !== 0 ? cmp : Number(a.id) - Number(b.id);
    })
    .map(c => ({
      id: Number(c.id),
      author: typeof c.user?.login === 'string' && c.user.login.trim() ? c.user.login.trim() : '维护者',
      body: c.body,
      createdAt: c.created_at,
      ...(typeof c.updated_at === 'string' && c.updated_at.trim() ? { updatedAt: c.updated_at } : {}),
    }));
  return normalizeFeedbackReplies(filtered) || [];
}
