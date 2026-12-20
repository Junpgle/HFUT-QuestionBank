import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Bug,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  LogIn,
  MessageSquarePlus,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { CURRENT_APP_VERSION } from '../config/quizConfig.js';
import { correctionAttribution, defaultCorrectionName } from '../utils/correctionAttribution.js';
import {
  FEEDBACK_DESC_MAX,
  FEEDBACK_DESC_MIN,
  FEEDBACK_STATUS_META,
  FEEDBACK_STEPS_MAX,
  FEEDBACK_TITLE_MAX,
  FEEDBACK_TITLE_MIN,
  FEEDBACK_TYPES,
  GITHUB_ISSUES_URL,
  GITHUB_NEW_ISSUE_URL,
  collectFeedbackEnvironment,
  validateFeedbackFieldErrors,
} from '../utils/feedbackContract.js';
import { getActiveStudyFeedbackPath } from './FeedbackContext.js';
import { describeFeedbackPagePath, resolveFeedbackPagePath } from '../utils/feedbackPageContext.js';

const TYPE_OPTIONS = [
  { key: 'bug', label: FEEDBACK_TYPES.bug, desc: '异常、报错、样式错位', icon: Bug },
  { key: 'feature', label: FEEDBACK_TYPES.feature, desc: '体验改进、新功能想法', icon: Lightbulb },
  { key: 'other', label: FEEDBACK_TYPES.other, desc: '使用咨询、内容建议', icon: MessageSquarePlus },
];

const STATUS_BADGE_CLASSES = {
  amber: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  red: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const FIELD_CLASS =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';

function formatDate(raw) {
  if (!raw) return '';
  const normalized = String(raw).includes('T') ? raw : `${String(raw).replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(raw);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function FeedbackHistory({ active, onJumpSubmit }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(active));
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listFeedback();
      if (!res) return;
      setItems(Array.isArray(res.items) ? res.items : []);
    } catch (err) {
      setError(err?.message || '暂时无法读取反馈记录');
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    api.listFeedback()
      .then(res => {
        if (cancelled || !res) return;
        setError('');
        setItems(Array.isArray(res.items) ? res.items : []);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err?.message || '暂时无法读取反馈记录');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setLoaded(true);
      });
    return () => { cancelled = true; };
  }, [active]);

  const handleCancel = async (id) => {
    setBusyId(id);
    setError('');
    try {
      const res = await api.cancelFeedback(id);
      if (res?.success) {
        setItems(prev => prev.map(item => (item.id === id ? { ...item, status: 'cancelled' } : item)));
      }
    } catch (err) {
      setError(err?.message || '撤回失败，请稍后重试');
    } finally {
      setBusyId('');
    }
  };

  if ((loading || !loaded) && items.length === 0) {
    return (
      <div role="status" className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        正在加载反馈记录…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          仅展示当前账号提交的最近 50 条站内反馈。
        </p>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          刷新
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {items.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-800/40">
          <Clock size={24} className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">暂无反馈记录</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">遇到 Bug 或有好点子，欢迎随时告诉我们。</p>
          <button
            type="button"
            onClick={onJumpSubmit}
            className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-bold text-white transition-colors hover:bg-blue-700"
          >
            <MessageSquarePlus size={14} aria-hidden="true" />
            去提交反馈
          </button>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map(item => {
            const statusMeta = FEEDBACK_STATUS_META[item.status] || FEEDBACK_STATUS_META.pending;
            const badgeClass = STATUS_BADGE_CLASSES[statusMeta.tone] || STATUS_BADGE_CLASSES.slate;
            const issueNum = Number(item.issue_number);
            const hasIssue = Number.isSafeInteger(issueNum) && issueNum > 0;
            const replies = Array.isArray(item.replies) ? item.replies : [];
            const latestReply = replies.length > 0 ? replies[replies.length - 1] : null;
            const earlierReplies = replies.length > 1 ? replies.slice(0, -1) : [];
            return (
              <li key={item.id} className="rounded-2xl border border-slate-200/90 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.6875rem] font-semibold ring-1 ring-inset ${badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      {replies.length > 0 && (
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.6875rem] font-semibold ring-1 ring-inset ${STATUS_BADGE_CLASSES.blue}`}>
                          已回复（{replies.length}）
                        </span>
                      )}
                      <span className="text-[0.6875rem] font-medium text-slate-500 dark:text-slate-400">
                        {FEEDBACK_TYPES[item.type] || FEEDBACK_TYPES.other}
                      </span>
                    </div>
                    <p className="mt-1.5 break-words text-sm font-bold text-slate-900 dark:text-slate-100">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      署名：{item.contributor} · {formatDate(item.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {hasIssue && (
                      <a
                        href={`${GITHUB_ISSUES_URL}/${issueNum}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-600 dark:bg-slate-900 dark:text-blue-300 dark:hover:border-blue-700"
                      >
                        #{issueNum}
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    )}
                    {item.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleCancel(item.id)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                      >
                        {busyId === item.id ? '撤回中…' : '撤回'}
                      </button>
                    )}
                  </div>
                </div>
                {latestReply ? (
                  <div className="mt-3 space-y-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs dark:border-blue-900/40 dark:bg-blue-950/25">
                    {earlierReplies.length > 0 && (
                      <details className="group">
                        <summary className="cursor-pointer select-none font-medium text-blue-700 hover:underline dark:text-blue-300">
                          查看更早的 {earlierReplies.length} 条回复
                        </summary>
                        <div className="mt-2 space-y-2 border-l-2 border-blue-200 pl-2.5 dark:border-blue-800">
                          {earlierReplies.map(reply => (
                            <div key={reply.id} className="space-y-0.5">
                              <p className="text-[0.6875rem] font-semibold text-slate-600 dark:text-slate-300">
                                维护者 · {reply.author}
                                <span className="ml-1.5 font-normal text-slate-400">
                                  {formatDate(reply.updatedAt || reply.createdAt)}
                                </span>
                              </p>
                              <p className="whitespace-pre-wrap break-words leading-5 text-slate-700 dark:text-slate-200">
                                {reply.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                    <div className="space-y-1">
                      <p className="flex flex-wrap items-center gap-x-1.5 text-[0.6875rem] font-bold text-blue-800 dark:text-blue-200">
                        <span>维护者 · {latestReply.author}</span>
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {formatDate(latestReply.updatedAt || latestReply.createdAt)}
                        </span>
                      </p>
                      <p className="whitespace-pre-wrap break-words leading-6 text-slate-800 dark:text-slate-100">
                        {latestReply.body}
                      </p>
                    </div>
                  </div>
                ) : item.status === 'open' ? (
                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    等待维护者查看与回复，回复将自动同步到这里。
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function FeedbackModal({ open, onClose }) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const stepsId = `${uid}-steps`;
  const nameId = `${uid}-name`;
  const consentId = `${uid}-consent`;
  const dialogTitleId = `${uid}-dialog-title`;

  const user = api.getCurrentUser();
  const [tab, setTab] = useState('submit');
  const [type, setType] = useState('bug');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState('');
  const location = useLocation();
  const [includeMeta, setIncludeMeta] = useState(true);
  const pagePath = resolveFeedbackPagePath(location.pathname, getActiveStudyFeedbackPath());
  const pageLabel = describeFeedbackPagePath(pagePath);
  const [environment] = useState(() => collectFeedbackEnvironment(CURRENT_APP_VERSION));
  const [name, setName] = useState(() => defaultCorrectionName(user));
  const [anonymous, setAnonymous] = useState(false);
  const [consent, setConsent] = useState(false);

  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);
  const [liveMessage, setLiveMessage] = useState('');

  const dialogRef = useRef(null);
  const titleInputRef = useRef(null);
  const descInputRef = useRef(null);
  const stepsInputRef = useRef(null);
  const nameInputRef = useRef(null);
  const consentInputRef = useRef(null);
  const requestClose = useCallback(() => {
    if (busy) return;
    onClose();
  }, [busy, onClose]);

  const busyRef = useRef(busy);
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    busyRef.current = busy;
    requestCloseRef.current = requestClose;
  }, [busy, requestClose]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();

    const viewport = window.visualViewport;
    const resize = () => {
      if (!viewport) return;
      dialog.style.setProperty('--feedback-viewport-height', `${viewport.height}px`);
      dialog.style.setProperty('--feedback-viewport-top', `${viewport.offsetTop}px`);
    };
    resize();
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);

    // Light-dismiss fallback for browsers without <dialog closedby="any"> support (e.g. Safari).
    const onBackdropClick = (event) => {
      if (event.target !== dialog || busyRef.current) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) requestCloseRef.current();
    };
    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    if (!supportsClosedBy) dialog.addEventListener('click', onBackdropClick);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      if (!supportsClosedBy) dialog.removeEventListener('click', onBackdropClick);
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const attribution = correctionAttribution(name, anonymous);
  const payload = {
    type,
    title,
    description,
    steps,
    pagePath: includeMeta ? pagePath : '',
    environment: includeMeta ? environment : '',
    contributor: anonymous ? '' : name,
    publishConsent: consent,
  };
  const fieldErrors = validateFeedbackFieldErrors(payload);
  if (!anonymous && attribution.error) {
    fieldErrors.contributor = attribution.error;
  }

  const showError = (field) => Boolean((submitAttempted || touched[field]) && fieldErrors[field]);
  const markTouched = (field) => {
    setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }));
    if (fieldErrors[field]) setLiveMessage(fieldErrors[field]);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setSteps('');
    setConsent(false);
    setTouched({});
    setSubmitAttempted(false);
    setServerError('');
    setSubmittedResult(null);
    setLiveMessage('');
  };

  const focusFirstInvalid = (errors) => {
    if (errors.title) titleInputRef.current?.focus();
    else if (errors.description) descInputRef.current?.focus();
    else if (errors.steps) stepsInputRef.current?.focus();
    else if (errors.contributor && !anonymous) nameInputRef.current?.focus();
    else if (errors.publishConsent) consentInputRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy || !user) return;
    setSubmitAttempted(true);
    setServerError('');

    if (Object.keys(fieldErrors).length > 0) {
      const firstMessage = fieldErrors.title || fieldErrors.description || fieldErrors.steps || fieldErrors.contributor || fieldErrors.publishConsent || '请检查表单内容';
      setLiveMessage(firstMessage);
      focusFirstInvalid(fieldErrors);
      return;
    }

    setBusy(true);
    try {
      const res = await api.submitFeedback({
        type,
        title: title.trim(),
        description: description.trim(),
        steps: steps.trim(),
        pagePath: includeMeta ? pagePath : '',
        environment: includeMeta ? environment : '',
        contributor: attribution.contributor,
        publishConsent: consent,
      });
      if (!res) return;
      if (!res.success) throw new Error(res.error || '提交未确认，请稍后重试');
      setSubmittedResult({ id: res.id, issueTrigger: res.issueTrigger });
      setLiveMessage('反馈已提交，将自动创建公开 GitHub Issue。');
    } catch (err) {
      const message = err?.message || '提交失败，请稍后重试';
      setServerError(message);
      setLiveMessage(message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: busy ? 'none' : 'any' })}
      data-qbank-feedback-dialog
      aria-labelledby={dialogTitleId}
      className="qbank-feedback-dialog qbank-native-dialog rounded-3xl border border-slate-200/80 bg-white text-slate-800 shadow-2xl backdrop:bg-slate-950/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <MessageSquarePlus size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={dialogTitleId} className="text-base font-extrabold tracking-tight text-slate-950 dark:text-slate-50">
                反馈与建议
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                公开反馈将转为 GitHub Issue，维护者回复会自动同步到「我的反馈」。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            aria-label="关闭反馈窗口"
            className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {user && (
          <div className="shrink-0 border-b border-slate-100 px-5 py-2.5 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="反馈面板切换">
              {[
                { key: 'submit', label: '提交反馈' },
                { key: 'history', label: '我的反馈' },
              ].map(item => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  onClick={() => setTab(item.key)}
                  className={
                    'min-h-9 rounded-lg px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ' +
                    (tab === item.key
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100')
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sr-only" aria-live="polite">{liveMessage}</div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {!user ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 px-5 py-8 text-center dark:border-slate-700 dark:bg-slate-800/40">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
                <LogIn size={22} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-slate-100">登录后即可站内提交反馈</h3>
              <p className="mt-2 max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">
                为了防止垃圾刷屏并方便你查看 GitHub Issue 处理进度，站内提交需先登录账号。你也可以直接前往 GitHub 提交 Issue。
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <a
                  href="#/?login=1"
                  onClick={requestClose}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                >
                  <LogIn size={16} aria-hidden="true" />
                  前往登录
                </a>
                <a
                  href={GITHUB_NEW_ISSUE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  在 GitHub 提交 Issue
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : tab === 'history' ? (
            <FeedbackHistory active={open && tab === 'history'} onJumpSubmit={() => setTab('submit')} />
          ) : submittedResult ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
                <CheckCircle2 size={26} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-extrabold text-slate-900 dark:text-slate-100">感谢你的反馈！</h3>
              <p className="mt-2 max-w-sm text-xs leading-6 text-slate-600 dark:text-slate-300">
                {submittedResult.issueTrigger === 'requested'
                  ? '反馈已入队并触发自动发布，通常几分钟内会生成公开的 GitHub Issue。'
                  : '反馈已保存，将在定时任务运行时（约 15 分钟内）自动创建公开的 GitHub Issue。'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setTab('history');
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                >
                  查看我的反馈
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  继续提交
                </button>
              </div>
            </div>
          ) : (
            <form id={`${uid}-form`} onSubmit={handleSubmit} noValidate className="space-y-4 text-sm">
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold text-slate-700 dark:text-slate-200">反馈类型</legend>
                <div className="grid grid-cols-3 gap-2">
                  {TYPE_OPTIONS.map(option => {
                    const Icon = option.icon;
                    const selected = type === option.key;
                    return (
                      <label
                        key={option.key}
                        className={
                          'flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors ' +
                          (selected
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-200'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-300')
                        }
                      >
                        <input
                          type="radio"
                          name={`${uid}-type`}
                          value={option.key}
                          checked={selected}
                          disabled={busy}
                          onChange={() => setType(option.key)}
                          className="sr-only"
                        />
                        <Icon size={17} aria-hidden="true" />
                        <span className="text-xs font-bold">{option.label}</span>
                        <span className="hidden text-[0.6875rem] opacity-80 sm:inline">{option.desc}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={titleId} className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    反馈标题 <span className="text-red-500" aria-hidden="true">*</span>
                  </label>
                  <span className="text-[0.6875rem] text-slate-400">{title.trim().length}/{FEEDBACK_TITLE_MAX}</span>
                </div>
                <input
                  ref={titleInputRef}
                  id={titleId}
                  type="text"
                  maxLength={FEEDBACK_TITLE_MAX}
                  value={title}
                  disabled={busy}
                  placeholder={`简要概括问题或建议（${FEEDBACK_TITLE_MIN}–${FEEDBACK_TITLE_MAX} 字）`}
                  aria-invalid={showError('title') ? 'true' : 'false'}
                  aria-describedby={showError('title') ? `${titleId}-error` : undefined}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => markTouched('title')}
                  className={FIELD_CLASS}
                />
                {showError('title') && (
                  <p id={`${titleId}-error`} className="text-xs text-red-600 dark:text-red-400">{fieldErrors.title}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={descId} className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    详细说明 <span className="text-red-500" aria-hidden="true">*</span>
                  </label>
                  <span className="text-[0.6875rem] text-slate-400">{description.trim().length}/{FEEDBACK_DESC_MAX}</span>
                </div>
                <textarea
                  ref={descInputRef}
                  id={descId}
                  rows={4}
                  maxLength={FEEDBACK_DESC_MAX}
                  value={description}
                  disabled={busy}
                  placeholder={type === 'bug'
                    ? `请描述遇到的问题、发生场景和影响（${FEEDBACK_DESC_MIN}–${FEEDBACK_DESC_MAX} 字）`
                    : `请描述你的建议和希望解决的场景（${FEEDBACK_DESC_MIN}–${FEEDBACK_DESC_MAX} 字）`}
                  aria-invalid={showError('description') ? 'true' : 'false'}
                  aria-describedby={showError('description') ? `${descId}-error` : undefined}
                  onChange={(e) => setDescription(e.target.value)}
                  onBlur={() => markTouched('description')}
                  className={FIELD_CLASS}
                />
                {showError('description') && (
                  <p id={`${descId}-error`} className="text-xs text-red-600 dark:text-red-400">{fieldErrors.description}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={stepsId} className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {type === 'bug' ? '复现步骤与预期结果（选填）' : '补充说明（选填）'}
                  </label>
                  <span className="text-[0.6875rem] text-slate-400">{steps.trim().length}/{FEEDBACK_STEPS_MAX}</span>
                </div>
                <textarea
                  ref={stepsInputRef}
                  id={stepsId}
                  rows={3}
                  maxLength={FEEDBACK_STEPS_MAX}
                  value={steps}
                  disabled={busy}
                  placeholder={type === 'bug' ? '1. 打开… 2. 点击… 3. 预期…，实际…' : '可以补充参考场景或交互想法'}
                  aria-invalid={showError('steps') ? 'true' : 'false'}
                  aria-describedby={showError('steps') ? `${stepsId}-error` : undefined}
                  onChange={(e) => setSteps(e.target.value)}
                  onBlur={() => markTouched('steps')}
                  className={FIELD_CLASS}
                />
                {showError('steps') && (
                  <p id={`${stepsId}-error`} className="text-xs text-red-600 dark:text-red-400">{fieldErrors.steps}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40">
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    checked={includeMeta}
                    disabled={busy}
                    onChange={(e) => setIncludeMeta(e.target.checked)}
                    className="mt-0.5 accent-blue-600"
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-200">附带当前页面与精简环境信息（不含账号 ID 或学习记录）</span>
                </label>
                {includeMeta && (
                  <p className="mt-1.5 break-all pl-5 text-[0.6875rem] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{pageLabel}</span>
                    <span className="font-mono">（{pagePath}）</span>
                    {environment ? <span className="font-mono"> · {environment}</span> : null}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor={nameId} className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  公开署名
                </label>
                <input
                  ref={nameInputRef}
                  id={nameId}
                  type="text"
                  maxLength={24}
                  value={name}
                  disabled={anonymous || busy}
                  placeholder="默认使用注册昵称，可自行修改"
                  aria-invalid={showError('contributor') ? 'true' : 'false'}
                  aria-describedby={showError('contributor') ? `${nameId}-error` : `${nameId}-help`}
                  onChange={(e) => {
                    setName(e.target.value);
                    setConsent(false);
                  }}
                  onBlur={() => markTouched('contributor')}
                  className={FIELD_CLASS}
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={anonymous}
                    disabled={busy}
                    onChange={(e) => {
                      setAnonymous(e.target.checked);
                      setConsent(false);
                    }}
                    className="accent-blue-600"
                  />
                  匿名提交（不公开注册昵称或自选署名）
                </label>
                {showError('contributor') ? (
                  <p id={`${nameId}-error`} className="text-xs text-red-600 dark:text-red-400">{fieldErrors.contributor}</p>
                ) : (
                  <p id={`${nameId}-help`} className="text-xs text-slate-500 dark:text-slate-400">
                    {anonymous ? '本次将以「匿名用户」公开展示。' : '署名会随反馈一起公开在 GitHub Issue 中。'}
                  </p>
                )}
              </div>

              <div className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 text-xs leading-relaxed text-slate-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-slate-300">
                <p>
                  本入口为<strong>公开反馈</strong>：提交后将自动创建公开 GitHub Issue。请勿填写真实姓名、学号、邮箱、手机号、密码、链接或他人隐私信息。账号关联仅用于限频、查询记录与撤回，不会发送给 GitHub。
                </p>
                <label className="flex cursor-pointer items-start gap-2 font-medium">
                  <input
                    ref={consentInputRef}
                    id={consentId}
                    type="checkbox"
                    checked={consent}
                    disabled={busy}
                    aria-invalid={showError('publishConsent') ? 'true' : 'false'}
                    aria-describedby={showError('publishConsent') ? `${consentId}-error` : undefined}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      markTouched('publishConsent');
                    }}
                    className="mt-0.5 accent-blue-600"
                  />
                  <span>
                    {anonymous
                      ? '我同意将本次反馈以匿名方式公开提交至 GitHub Issue（可能在境外处理）。'
                      : '我同意将本次反馈及当前署名公开提交至 GitHub Issue（可能在境外处理）。'}
                  </span>
                </label>
                {showError('publishConsent') && (
                  <p id={`${consentId}-error`} className="text-xs font-medium text-red-600 dark:text-red-400">{fieldErrors.publishConsent}</p>
                )}
              </div>

              {serverError && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              )}
            </form>
          )}
        </div>

        <footer className="shrink-0 space-y-2 border-t border-slate-100 px-5 py-3 dark:border-slate-800">
          {user && tab === 'submit' && !submittedResult && (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={requestClose}
                disabled={busy}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                取消
              </button>
              <button
                type="submit"
                form={`${uid}-form`}
                disabled={busy}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
                {busy ? '提交中…' : '提交公开反馈'}
              </button>
            </div>
          )}
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.6875rem] leading-5 text-slate-500 dark:text-slate-400">
            <span>
              涉及账号、隐私或版权等敏感事项请勿公开，详见{' '}
              <a href="#/privacy" onClick={requestClose} className="text-blue-600 underline dark:text-blue-400">隐私政策</a>。
            </span>
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-slate-600 hover:text-blue-600 hover:underline dark:text-slate-300 dark:hover:text-blue-400"
            >
              查看全部 Issues
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </p>
        </footer>
      </div>
    </dialog>
  );
}
