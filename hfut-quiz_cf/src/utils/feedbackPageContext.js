const ALLOWED_MODES = new Set([
  'dashboard',
  'quiz',
  'memorize',
  'mistakes',
  'favorites',
  'ranking',
  'browse',
  'smart-learning',
]);

const MODE_LABELS = Object.freeze({
  dashboard: '课程主页',
  quiz: '刷题练习',
  memorize: '背题模式',
  mistakes: '错题巩固',
  favorites: '收藏题目',
  ranking: '易错榜单',
  browse: '题库浏览',
  'smart-learning': '智能学习',
});

const ROUTE_LABELS = Object.freeze({
  '#/': '首页（选择科目）',
  '#/square': '题库广场',
  '#/report': '学习数据',
  '#/account': '账号与数据',
  '#/about': '关于 Qbank',
  '#/introduce': '产品介绍',
  '#/privacy': '隐私政策',
  '#/terms': '服务条款',
  '#/register': '账号注册',
  '#/reset-password': '找回密码',
  '#/login': '登录页',
});

function sanitizeSubjectSlug(selectedSubject, isCustomSubject = false) {
  const raw = typeof selectedSubject === 'string' ? selectedSubject.trim() : '';
  if (!raw) return '';
  if (raw.startsWith('private-')) return 'private';
  if (isCustomSubject || raw.startsWith('custom-')) return 'custom';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function sanitizePathname(pathname) {
  const raw = typeof pathname === 'string' && pathname.trim() ? pathname.trim() : '/';
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  const cleaned = withSlash.replace(/[^a-zA-Z0-9/._-]/g, '').slice(0, 80);
  return cleaned || '/';
}

export function buildStudyFeedbackPath({
  inSquare = false,
  showLoginScreen = false,
  selectedSubject = null,
  isCustomSubject = false,
  currentMode = 'dashboard',
} = {}) {
  if (inSquare) return '#/square';
  if (showLoginScreen) return '#/login';
  if (!selectedSubject) return '#/';

  const mode = ALLOWED_MODES.has(currentMode) ? currentMode : 'dashboard';
  const subject = sanitizeSubjectSlug(selectedSubject, isCustomSubject);
  const path = subject ? `#/${mode}?subject=${subject}` : `#/${mode}`;
  return path.slice(0, 120);
}

export function resolveFeedbackPagePath(pathname, activeStudyPath = '') {
  const safePathname = sanitizePathname(pathname);
  if (safePathname === '/' && typeof activeStudyPath === 'string' && activeStudyPath.startsWith('#/')) {
    return activeStudyPath.slice(0, 120);
  }
  return `#${safePathname}`.slice(0, 120);
}

export function describeFeedbackPagePath(pagePath) {
  if (typeof pagePath !== 'string' || !pagePath.trim()) return '未知页面';
  const trimmed = pagePath.trim();
  if (Object.hasOwn(ROUTE_LABELS, trimmed)) return ROUTE_LABELS[trimmed];

  const [base, query = ''] = trimmed.split('?');
  const modeKey = base.replace(/^#\//, '');
  if (Object.hasOwn(MODE_LABELS, modeKey)) {
    const params = new URLSearchParams(query);
    const subject = params.get('subject') || '';
    const subjectLabel = subject === 'private'
      ? '私有题库'
      : subject === 'custom'
        ? '自定义题库'
        : subject;
    return subjectLabel ? `${MODE_LABELS[modeKey]} · ${subjectLabel}` : MODE_LABELS[modeKey];
  }
  return trimmed;
}
