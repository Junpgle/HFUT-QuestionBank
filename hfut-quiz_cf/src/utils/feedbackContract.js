export const GITHUB_REPO_URL = 'https://github.com/Junpgle/HFUT-QuestionBank';
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
export const GITHUB_NEW_ISSUE_URL = `${GITHUB_REPO_URL}/issues/new/choose`;

export const FEEDBACK_TYPES = Object.freeze({
  bug: '问题反馈',
  feature: '功能建议',
  other: '其他反馈',
});

export const FEEDBACK_TYPE_KEYS = Object.freeze(Object.keys(FEEDBACK_TYPES));

export const FEEDBACK_TITLE_MIN = 4;
export const FEEDBACK_TITLE_MAX = 80;
export const FEEDBACK_DESC_MIN = 10;
export const FEEDBACK_DESC_MAX = 2000;
export const FEEDBACK_STEPS_MAX = 1000;
export const FEEDBACK_PAGE_PATH_MAX = 120;
export const FEEDBACK_ENV_MAX = 200;
export const FEEDBACK_CONTRIBUTOR_MAX = 24;
export const MAX_FEEDBACK_REPLIES = 20;
export const MAX_FEEDBACK_REPLY_LENGTH = 2000;
const MAX_FEEDBACK_REPLIES_JSON_BYTES = 24000;
// eslint-disable-next-line no-control-regex
const REPLY_CONTROL_CHARS = /[\x00-\x08\x0b\x0c\x0e-\x1f]/g;
const UTF8_ENCODER = new TextEncoder();

export function normalizeFeedbackReplies(raw) {
  if (!Array.isArray(raw)) return null;
  const items = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') return null;
    const id = Number(entry.id);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    const author = typeof entry.author === 'string'
      ? entry.author.replace(REPLY_CONTROL_CHARS, '').trim().slice(0, 40)
      : '';
    const body = typeof entry.body === 'string'
      ? entry.body.replace(/\r\n/g, '\n').replace(REPLY_CONTROL_CHARS, '').trim().slice(0, MAX_FEEDBACK_REPLY_LENGTH)
      : '';
    const createdAt = typeof entry.createdAt === 'string'
      ? entry.createdAt.replace(REPLY_CONTROL_CHARS, '').trim().slice(0, 40)
      : '';
    const updatedAt = typeof entry.updatedAt === 'string'
      ? entry.updatedAt.replace(REPLY_CONTROL_CHARS, '').trim().slice(0, 40)
      : '';
    if (!author || !body || !createdAt) continue;
    items.push({ id, author, body, createdAt, ...(updatedAt ? { updatedAt } : {}) });
  }
  const sliced = items.slice(-MAX_FEEDBACK_REPLIES);
  while (sliced.length > 0 && UTF8_ENCODER.encode(JSON.stringify(sliced)).length > MAX_FEEDBACK_REPLIES_JSON_BYTES) {
    sliced.shift();
  }
  return sliced;
}

export function parseStoredReplies(jsonText) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) return [];
  try {
    const parsed = JSON.parse(jsonText);
    return normalizeFeedbackReplies(parsed) || [];
  } catch {
    return [];
  }
}

export const FEEDBACK_STATUS_META = Object.freeze({
  pending: { label: '排队发布中', tone: 'amber' },
  processing: { label: '正在创建 Issue', tone: 'blue' },
  open: { label: '已公开 Issue', tone: 'emerald' },
  closed: { label: '已关闭', tone: 'slate' },
  failed: { label: '发布失败', tone: 'red' },
  cancelled: { label: '已撤回', tone: 'slate' },
});

// eslint-disable-next-line no-control-regex
const PUBLIC_TEXT_FORBIDDEN = /[<>@\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]/u;
const PUBLIC_TEXT_LINKS_OR_PHONE = /(https?:\/\/|www\.|\/\/|!\[|\]\(|\[[^\]\n]*\]:|\b1[3-9]\d{9}\b)/i;
const PAGE_PATH_PATTERN = /^[#/?a-zA-Z0-9._=&-]{0,120}$/;
const CONTRIBUTOR_PATTERN = /^[\p{L}\p{N}_ -]{1,24}$/u;

export function publicFeedbackText(value) {
  if (typeof value !== 'string') return false;
  return !PUBLIC_TEXT_FORBIDDEN.test(value) && !PUBLIC_TEXT_LINKS_OR_PHONE.test(value);
}

const trimText = (value, max) => (typeof value === 'string' && value.length <= max ? value.trim() : null);

export function validateFeedbackInput(input) {
  if (!input || typeof input !== 'object') return null;
  if (!FEEDBACK_TYPE_KEYS.includes(input.type)) return null;
  if (input.publishConsent !== true) return null;

  const title = trimText(input.title, FEEDBACK_TITLE_MAX);
  const description = trimText(input.description, FEEDBACK_DESC_MAX);
  const steps = input.steps === undefined ? '' : trimText(input.steps, FEEDBACK_STEPS_MAX);
  const pagePath = input.pagePath === undefined ? '' : trimText(input.pagePath, FEEDBACK_PAGE_PATH_MAX);
  const environment = input.environment === undefined ? '' : trimText(input.environment, FEEDBACK_ENV_MAX);
  const rawContributor = input.contributor === undefined ? '' : trimText(input.contributor, FEEDBACK_CONTRIBUTOR_MAX);

  if (!title || title.length < FEEDBACK_TITLE_MIN || !publicFeedbackText(title)) return null;
  if (!description || description.length < FEEDBACK_DESC_MIN || !publicFeedbackText(description)) return null;
  if (steps === null || (steps && !publicFeedbackText(steps))) return null;
  if (pagePath === null || (pagePath && !PAGE_PATH_PATTERN.test(pagePath))) return null;
  if (environment === null || (environment && !publicFeedbackText(environment))) return null;
  if (rawContributor === null) return null;
  if (rawContributor && (!CONTRIBUTOR_PATTERN.test(rawContributor) || /\d{8,}/.test(rawContributor))) return null;

  return {
    type: input.type,
    title,
    description,
    steps,
    pagePath,
    environment,
    contributor: rawContributor || '匿名用户',
  };
}

export function validateFeedbackFieldErrors(input) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { form: '表单内容无效' };
  }
  if (!FEEDBACK_TYPE_KEYS.includes(input.type)) {
    errors.type = '请选择反馈类型';
  }
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (!title) errors.title = '请填写反馈标题';
  else if (title.length < FEEDBACK_TITLE_MIN) errors.title = `标题至少需要 ${FEEDBACK_TITLE_MIN} 个字`;
  else if (title.length > FEEDBACK_TITLE_MAX) errors.title = `标题不能超过 ${FEEDBACK_TITLE_MAX} 个字`;
  else if (!publicFeedbackText(title)) errors.title = '标题不得包含链接、手机号、@提及、HTML 或特殊控制字符';

  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (!description) errors.description = '请填写详细说明';
  else if (description.length < FEEDBACK_DESC_MIN) errors.description = `详细说明至少需要 ${FEEDBACK_DESC_MIN} 个字`;
  else if (description.length > FEEDBACK_DESC_MAX) errors.description = `详细说明不能超过 ${FEEDBACK_DESC_MAX} 个字`;
  else if (!publicFeedbackText(description)) errors.description = '详细说明不得包含链接、手机号、@提及、HTML 或特殊控制字符';

  const steps = typeof input.steps === 'string' ? input.steps.trim() : '';
  if (steps.length > FEEDBACK_STEPS_MAX) errors.steps = `复现步骤不能超过 ${FEEDBACK_STEPS_MAX} 个字`;
  else if (steps && !publicFeedbackText(steps)) errors.steps = '复现步骤不得包含链接、手机号、@提及、HTML 或特殊控制字符';

  const pagePath = typeof input.pagePath === 'string' ? input.pagePath.trim() : '';
  if (pagePath && (pagePath.length > FEEDBACK_PAGE_PATH_MAX || !PAGE_PATH_PATTERN.test(pagePath))) {
    errors.pagePath = '页面路径格式无效';
  }

  const environment = typeof input.environment === 'string' ? input.environment.trim() : '';
  if (environment.length > FEEDBACK_ENV_MAX) errors.environment = `环境信息不能超过 ${FEEDBACK_ENV_MAX} 个字`;
  else if (environment && !publicFeedbackText(environment)) errors.environment = '环境信息不得包含链接、手机号、@提及或 HTML';

  const rawContributor = typeof input.contributor === 'string' ? input.contributor.trim() : '';
  if (rawContributor && (!CONTRIBUTOR_PATTERN.test(rawContributor) || /\d{8,}/.test(rawContributor))) {
    errors.contributor = '署名须为 1–24 个字符，仅支持文字、数字、空格、下划线和连字符，不能包含连续 8 位及以上数字';
  }

  if (input.publishConsent !== true) {
    errors.publishConsent = '请先确认同意将本次反馈公开提交到 GitHub Issue';
  }

  return errors;
}

function summarizeUserAgent(ua = '') {
  const s = String(ua);
  let os = '未知系统';
  if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS';
  else if (/Android/i.test(s)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(s)) os = 'macOS';
  else if (/Windows/i.test(s)) os = 'Windows';
  else if (/Linux/i.test(s)) os = 'Linux';

  let browser = '未知浏览器';
  const edg = s.match(/Edg\/(\d+)/);
  const opr = s.match(/OPR\/(\d+)/);
  const chr = s.match(/Chrome\/(\d+)/);
  const ffx = s.match(/Firefox\/(\d+)/);
  const saf = s.match(/Version\/(\d+).+Safari\//);
  const mic = s.match(/MicroMessenger\/(\d+)/);
  if (mic) browser = `WeChat ${mic[1]}`;
  else if (edg) browser = `Edge ${edg[1]}`;
  else if (opr) browser = `Opera ${opr[1]}`;
  else if (chr) browser = `Chrome ${chr[1]}`;
  else if (ffx) browser = `Firefox ${ffx[1]}`;
  else if (saf) browser = `Safari ${saf[1]}`;

  return `${os} / ${browser}`;
}

export function collectFeedbackEnvironment(appVersion = '') {
  const parts = [];
  if (typeof appVersion === 'string' && appVersion.trim()) {
    const safeVer = appVersion.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24);
    if (safeVer) parts.push(`Qbank v${safeVer}`);
  }
  if (typeof navigator !== 'undefined' && navigator.userAgent) {
    parts.push(summarizeUserAgent(navigator.userAgent));
  }
  if (typeof window !== 'undefined' && Number.isFinite(window.innerWidth) && Number.isFinite(window.innerHeight)) {
    parts.push(`${Math.round(window.innerWidth)}x${Math.round(window.innerHeight)}`);
  }
  return parts.join(' · ').slice(0, FEEDBACK_ENV_MAX);
}
