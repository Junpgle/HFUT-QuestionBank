import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Flag,
  History,
  Info,
  KeyRound,
  Loader2,
  LockKeyhole,
  RefreshCw,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatInviteTimestamp } from '../utils/privateBankInviteView.js';
import { CORRECTION_TYPES, isObjective } from '../utils/correctionContract.js';
import { formatDisplayQuestionId } from '../utils/questionId.js';

const CORRECTION_STATUS_META = {
  open: {
    label: '待处理',
    badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
  },
  resolved: {
    label: '已处理',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
  },
  dismissed: {
    label: '已忽略',
    badgeClass: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30',
  },
};

function formatAnswerText(answer, baseline) {
  if (Array.isArray(answer) && Array.isArray(baseline?.options) && isObjective(baseline?.type)) {
    return answer.map(index => `${String.fromCharCode(65 + index)}. ${baseline.options[index] ?? ''}`).join('；');
  }
  return String(answer ?? '');
}

const dateText = value => (value ? formatInviteTimestamp(value) : '永久有效');

const INVITE_STATUS_META = {
  active: {
    label: '可兑换',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
    dotClass: 'bg-emerald-500',
  },
  used: {
    label: '已用完',
    badgeClass: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30',
    dotClass: 'bg-slate-400',
  },
  expired: {
    label: '已过期',
    badgeClass: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
    dotClass: 'bg-amber-500',
  },
  revoked: {
    label: '已撤销',
    badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/20',
    dotClass: 'bg-rose-500',
  },
};

function ToggleSwitch({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 transition hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-900/70 dark:hover:border-slate-600">
      <div className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {description}
          </span>
        )}
      </div>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={Boolean(checked)}
          onChange={event => onChange(event.target.checked)}
        />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full bg-slate-200 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/60 peer-focus-visible:ring-offset-2 dark:bg-slate-700 dark:peer-checked:bg-indigo-500 dark:peer-focus-visible:ring-offset-slate-900"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}

function InviteRow({ invite, busyId, onRevokeInvite }) {
  const isDynamic = invite.type === 'dynamic';
  const statusMeta = INVITE_STATUS_META[invite.status] || INVITE_STATUS_META.revoked;
  const remaining =
    invite.status === 'active' && invite.maxUses != null
      ? Math.max(0, Number(invite.maxUses) - Number(invite.usedCount || 0))
      : null;

  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ' +
            (isDynamic
              ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
              : 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300')
          }
        >
          {isDynamic ? <Sparkles size={16} /> : <KeyRound size={16} />}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <strong className="font-bold text-slate-800 dark:text-slate-100">
              {isDynamic ? '动态单次码' : '静态共享码'}
            </strong>
            <span className={'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ' + statusMeta.badgeClass}>
              <span className={'h-1.5 w-1.5 rounded-full ' + statusMeta.dotClass} aria-hidden="true" />
              {statusMeta.label}
            </span>
            <span className="rounded-md bg-slate-100/90 px-2 py-0.5 text-[0.6875rem] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              已兑 {invite.usedCount ?? 0}/{invite.maxUses ?? '不限'}
              {remaining != null ? ` · 剩 ${remaining}` : ''}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[0.6875rem] leading-5 text-slate-500 dark:text-slate-400">
            <span>创建：{formatInviteTimestamp(invite.createdAt)}</span>
            <span>有效期：{dateText(invite.expiresAt)}</span>
            {invite.revokedAt && <span>撤销：{formatInviteTimestamp(invite.revokedAt)}</span>}
          </div>
        </div>
      </div>
      {invite.status === 'active' && (
        <button
          type="button"
          onClick={() => onRevokeInvite(invite)}
          disabled={busyId === invite.id}
          className="shrink-0 rounded-xl border border-slate-200/80 bg-slate-100/80 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/50 dark:hover:text-red-400"
        >
          {busyId === invite.id ? '撤销中…' : '撤销'}
        </button>
      )}
    </div>
  );
}

export function PrivateBankManageModal({
  bank,
  activeTab,
  onTabChange,
  loading,
  groupedInvites,
  historyOpen,
  onToggleHistory,
  inviteType,
  onInviteTypeChange,
  maxUses,
  onMaxUsesChange,
  expiresAt,
  onExpiresAtChange,
  creatingInvite,
  onCreateInvite,
  newCode,
  onCopyCode,
  onCopyShare,
  onShareInvite,
  onRevokeInvite,
  grants,
  onRevokeGrant,
  corrections = [],
  loadingCorrections = false,
  onRefreshCorrections,
  onUpdateCorrectionStatus,
  onCopyCorrection,
  listing,
  onListingChange,
  savingListing,
  onSaveListing,
  onDeleteBank,
  busyId,
  error,
  notice,
  onClose,
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const copyTimerRef = useRef(null);
  const [copiedValue, setCopiedValue] = useState('');
  const [correctionFilter, setCorrectionFilter] = useState('open');

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const copiedCode = Boolean(newCode) && copiedValue === newCode;

  const isOpen = Boolean(bank);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return undefined;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [isOpen]);

  // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g. Safari).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen || 'closedBy' in HTMLDialogElement.prototype) return undefined;
    const isOutside = event => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    const handlePointerDown = event => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = event => {
      if (pressedOutside && isOutside(event)) onCloseRef.current?.();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isOpen]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );

  if (!bank) return null;

  const handleCopyCode = async () => {
    await onCopyCode?.();
    setCopiedValue(newCode);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedValue(''), 1800);
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const openCorrectionCount = corrections.filter(item => item.status === 'open').length;
  const visibleCorrections = correctionFilter === 'open' ? corrections.filter(item => item.status === 'open') : corrections;

  const tabs = [
    { id: 'invites', label: '邀请码', Icon: KeyRound, count: groupedInvites.active.length },
    { id: 'grants', label: '已授权', Icon: Users, count: grants.length },
    { id: 'corrections', label: '勘误反馈', Icon: Flag, count: openCorrectionCount },
    { id: 'settings', label: '展示设置', Icon: Settings2, count: null },
  ];

  return (
    <dialog
      ref={dialogRef}
      data-qbank-manage-dialog
      aria-labelledby="private-bank-manage-title"
      closedby="any"
      onCancel={event => {
        event.preventDefault();
        onClose?.();
      }}
      className="qbank-modal-panel qbank-native-dialog m-auto w-[calc(100%-1rem)] max-w-2xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex max-h-[inherit] flex-col overflow-hidden">
        <header className="shrink-0 border-b border-slate-100 px-5 pt-5 pb-4 dark:border-slate-800 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                {bank.icon ? <span aria-hidden="true">{bank.icon}</span> : <LockKeyhole size={20} aria-hidden="true" />}
              </div>
              <div className="min-w-0">
                <h2
                  id="private-bank-manage-title"
                  className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50"
                >
                  管理私有题库
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="max-w-[16rem] truncate font-medium text-slate-700 dark:text-slate-300">
                    {bank.name}
                  </span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    v{bank.version}
                  </span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {bank.questionCount ?? 0} 题
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="管理分类"
            className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/90 p-1 sm:grid-cols-4 dark:bg-slate-950/80"
          >
            {tabs.map(tab => {
              const selected = activeTab === tab.id;
              const Icon = tab.Icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={
                    'flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 ' +
                    (selected
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200')
                  }
                >
                  <Icon size={14} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                  {tab.count !== null && (
                    <span
                      className={
                        'rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums ' +
                        (selected
                          ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300'
                          : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400')
                      }
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-12 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="animate-spin text-indigo-500" size={22} />
              <span>正在读取管理信息…</span>
            </div>
          ) : (
            <>
              {activeTab === 'invites' && (
                <div className="space-y-5">
                  <section className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
                        <button
                          type="button"
                          onClick={() => onInviteTypeChange('dynamic')}
                          aria-pressed={inviteType === 'dynamic'}
                          className={
                            'rounded-lg px-3 py-1.5 text-xs font-bold transition ' +
                            (inviteType === 'dynamic'
                              ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white')
                          }
                        >
                          动态单次码
                        </button>
                        <button
                          type="button"
                          onClick={() => onInviteTypeChange('static')}
                          aria-pressed={inviteType === 'static'}
                          className={
                            'rounded-lg px-3 py-1.5 text-xs font-bold transition ' +
                            (inviteType === 'static'
                              ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white')
                          }
                        >
                          静态共享码
                        </button>
                      </div>
                      <p className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                        {inviteType === 'dynamic'
                          ? '单人有效，刷新后旧动态码立即失效'
                          : '可多人重复兑换，支持限制兑换人数'}
                      </p>
                    </div>

                    <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
                      {inviteType === 'static' && (
                        <label className="block min-w-0 flex-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                          最多兑换人数（留空不限）
                          <input
                            type="number"
                            min="1"
                            max="10000"
                            value={maxUses}
                            onChange={event => onMaxUsesChange(event.target.value)}
                            placeholder="不限"
                            className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </label>
                      )}
                      <label className="block min-w-0 flex-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                        有效期（留空永久有效）
                        <input
                          type="datetime-local"
                          value={expiresAt}
                          onChange={event => onExpiresAtChange(event.target.value)}
                          className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={onCreateInvite}
                        disabled={creatingInvite}
                        className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400 sm:w-auto"
                      >
                        {creatingInvite ? (
                          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <KeyRound size={14} aria-hidden="true" />
                        )}
                        {creatingInvite
                          ? '正在生成…'
                          : inviteType === 'dynamic'
                            ? '刷新动态邀请码'
                            : '生成静态邀请码'}
                      </button>
                    </div>

                    {newCode && (
                      <div className="mt-4 rounded-xl border border-emerald-200/90 bg-emerald-50/70 p-3.5 dark:border-emerald-800/70 dark:bg-emerald-950/35">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            邀请码只显示这一次，请立即复制保存
                          </p>
                        </div>
                        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-white px-3 py-2 dark:border-emerald-800/70 dark:bg-slate-950">
                          <code className="min-w-0 flex-1 break-all font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-slate-100">
                            {newCode}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyCode}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                            aria-label="复制邀请码"
                          >
                            {copiedCode ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                            <span>{copiedCode ? '已复制' : '复制'}</span>
                          </button>
                        </div>
                        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={onCopyShare}
                            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Copy size={13} aria-hidden="true" />
                            复制完整邀请内容
                          </button>
                          <button
                            type="button"
                            onClick={onShareInvite}
                            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                          >
                            <Share2 size={13} aria-hidden="true" />
                            {canNativeShare ? '系统分享' : '分享邀请（复制）'}
                          </button>
                        </div>
                        <p className="mt-2 text-[0.6875rem] leading-relaxed text-emerald-800/75 dark:text-emerald-300/75">
                          分享内容包含 Qbank 介绍、题库信息和专属链接。邀请码放在链接片段中，打开网站后由浏览器本地识别。
                        </p>
                      </div>
                    )}
                  </section>

                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">可用邀请码</h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {groupedInvites.active.length}
                        </span>
                      </div>
                      <span className="text-[0.6875rem] text-slate-400 dark:text-slate-500">按创建时间倒序</span>
                    </div>

                    {groupedInvites.active.length ? (
                      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
                        {groupedInvites.active.map(invite => (
                          <InviteRow
                            key={invite.id}
                            invite={invite}
                            busyId={busyId}
                            onRevokeInvite={onRevokeInvite}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        暂无可用邀请码，可在上方生成。
                      </div>
                    )}
                  </section>

                  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/60">
                    <button
                      type="button"
                      aria-expanded={historyOpen}
                      aria-controls="private-bank-invite-history"
                      onClick={onToggleHistory}
                      className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/40"
                    >
                      <History size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="flex flex-1 items-center gap-2">
                        <span>历史邀请码</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {groupedInvites.history.length}
                        </span>
                      </span>
                      <span className="text-[0.6875rem] font-normal text-slate-400 dark:text-slate-500">
                        已撤销 / 过期 / 用完
                      </span>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={
                          'shrink-0 text-slate-400 transition-transform duration-200 ' +
                          (historyOpen ? 'rotate-180' : '')
                        }
                      />
                    </button>
                    {historyOpen && (
                      <div
                        id="private-bank-invite-history"
                        className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800"
                      >
                        {groupedInvites.history.length ? (
                          groupedInvites.history.map(invite => (
                            <InviteRow
                              key={invite.id}
                              invite={invite}
                              busyId={busyId}
                              onRevokeInvite={onRevokeInvite}
                            />
                          ))
                        ) : (
                          <p className="px-4 py-5 text-center text-xs text-slate-400 dark:text-slate-500">
                            暂无历史记录
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'grants' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 px-0.5">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">已授权用户</h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {grants.length}
                    </span>
                  </div>
                  {grants.length ? (
                    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
                      {grants.map(grant => {
                        const displayName = grant.username || `用户 ${grant.userId}`;
                        const initial = displayName.trim().slice(0, 1).toUpperCase() || 'U';
                        return (
                          <div
                            key={grant.userId}
                            className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                              >
                                {initial}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                                  {displayName}
                                </p>
                                <p className="mt-0.5 text-[0.6875rem] text-slate-500 dark:text-slate-400">
                                  授权于 {dateText(grant.grantedAt)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRevokeGrant(grant)}
                              disabled={busyId === 'user-' + grant.userId}
                              className="shrink-0 rounded-xl border border-slate-200/80 bg-slate-100/80 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:opacity-50 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-red-900/60 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                            >
                              {busyId === 'user-' + grant.userId ? '撤销中…' : '撤销访问'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                        <Users size={18} aria-hidden="true" />
                      </span>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">暂时没有其他用户解锁。</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'corrections' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                      <button
                        type="button"
                        onClick={() => setCorrectionFilter('open')}
                        aria-pressed={correctionFilter === 'open'}
                        className={
                          'rounded-lg px-3 py-1.5 text-xs font-bold transition ' +
                          (correctionFilter === 'open'
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white')
                        }
                      >
                        待处理 ({openCorrectionCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCorrectionFilter('all')}
                        aria-pressed={correctionFilter === 'all'}
                        className={
                          'rounded-lg px-3 py-1.5 text-xs font-bold transition ' +
                          (correctionFilter === 'all'
                            ? 'bg-white text-indigo-600 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white')
                        }
                      >
                        全部 ({corrections.length})
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={onRefreshCorrections}
                      disabled={loadingCorrections}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <RefreshCw size={13} className={loadingCorrections ? 'animate-spin' : ''} aria-hidden="true" />
                      刷新
                    </button>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-200">
                    <Info size={15} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                    <span>
                      已授权用户的勘误反馈已加密存储，仅作为创建者的你可解密查看。核对无误后请更新本地题库 JSON 并通过「更新题库文件」发布新版本，然后在此标记为已处理。
                    </span>
                  </div>

                  {visibleCorrections.length ? (
                    <div className="space-y-3">
                      {visibleCorrections.map(item => {
                        const statusMeta = CORRECTION_STATUS_META[item.status] || CORRECTION_STATUS_META.open;
                        const changes = item.correction?.changes || {};
                        const baseline = item.correction?.baseline || {};
                        const outdated = Number(item.bankVersion) < Number(bank.version);
                        const isBusy = busyId === 'corr-' + item.id;
                        return (
                          <article
                            key={item.id}
                            className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[0.6875rem] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                  {formatDisplayQuestionId(item.questionId)}
                                </code>
                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                  {CORRECTION_TYPES[item.kind] || item.kind}
                                </span>
                                <span className={'rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ' + statusMeta.badgeClass}>
                                  {statusMeta.label}
                                </span>
                                {outdated && (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.6875rem] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                    来自旧版 v{item.bankVersion}
                                  </span>
                                )}
                              </div>
                              <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400">
                                {item.submitter} · {formatInviteTimestamp(item.createdAt)}
                              </span>
                            </div>

                            {item.decryptError ? (
                              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-300">
                                该条勘误加密数据无法解密，可能使用了旧的密钥格式。
                              </p>
                            ) : (
                              <div className="space-y-2.5 text-xs">
                                {item.stem && (
                                  <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950/60">
                                    <p className="font-semibold text-slate-500 dark:text-slate-400">原题干</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700 dark:text-slate-200">{item.stem}</p>
                                  </div>
                                )}

                                {changes.stem && (
                                  <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 px-3 py-2 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                    <p className="font-semibold text-indigo-700 dark:text-indigo-300">建议题干</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-800 dark:text-slate-100">{changes.stem}</p>
                                  </div>
                                )}

                                {Array.isArray(changes.options) && (
                                  <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 px-3 py-2 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                    <p className="font-semibold text-indigo-700 dark:text-indigo-300">建议选项</p>
                                    <ul className="mt-1 space-y-1 text-slate-800 dark:text-slate-100">
                                      {changes.options.map((opt, idx) => (
                                        <li key={idx} className="break-words">
                                          {String.fromCharCode(65 + idx)}. {opt}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}

                                {changes.answer !== undefined && (
                                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                                    <p className="font-semibold text-emerald-700 dark:text-emerald-300">建议答案</p>
                                    {baseline.answer && (
                                      <p className="mt-1 break-words text-slate-500 line-through dark:text-slate-400">
                                        原答案：{formatAnswerText(baseline.answer, baseline)}
                                      </p>
                                    )}
                                    <p className="mt-0.5 whitespace-pre-wrap break-words font-medium text-slate-800 dark:text-slate-100">
                                      {formatAnswerText(changes.answer, baseline)}
                                    </p>
                                  </div>
                                )}

                                {changes.explanation && (
                                  <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 px-3 py-2 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                                    <p className="font-semibold text-indigo-700 dark:text-indigo-300">建议解析</p>
                                    {item.original && item.original !== '暂无解析' && (
                                      <p className="mt-1 whitespace-pre-wrap break-words text-slate-500 dark:text-slate-400">
                                        原解析：{item.original}
                                      </p>
                                    )}
                                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-800 dark:text-slate-100">{changes.explanation}</p>
                                  </div>
                                )}

                                {item.reason && (
                                  <div className="rounded-xl bg-amber-50/60 px-3 py-2 dark:bg-amber-950/25">
                                    <p className="font-semibold text-amber-800 dark:text-amber-300">勘误理由与依据</p>
                                    <p className="mt-1 whitespace-pre-wrap break-words text-slate-700 dark:text-slate-200">{item.reason}</p>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                              {!item.decryptError && (
                                <button
                                  type="button"
                                  onClick={() => onCopyCorrection?.(item)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                  <Copy size={13} aria-hidden="true" />
                                  复制详情
                                </button>
                              )}
                              {item.status === 'open' ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onUpdateCorrectionStatus?.(item, 'dismissed')}
                                    className="rounded-xl border border-slate-200/80 bg-slate-100/80 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-200/70 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    忽略
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onUpdateCorrectionStatus?.(item, 'resolved')}
                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    <Check size={13} aria-hidden="true" />
                                    {isBusy ? '更新中…' : '标记已处理'}
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => onUpdateCorrectionStatus?.(item, 'open')}
                                  className="rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                >
                                  {isBusy ? '更新中…' : '重新打开'}
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center dark:border-slate-800">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                        <Flag size={18} aria-hidden="true" />
                      </span>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {correctionFilter === 'open' ? '暂无待处理的勘误反馈。' : '还没有收到任何勘误反馈。'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-4">
                  {!listing ? (
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                      展示设置暂不可用；邀请码生成、兑换及授权管理不受此项影响。
                    </div>
                  ) : (
                    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/35">
                      <div>
                        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">展示与试用设置</h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          控制题库简介、题库广场公开状态以及免费试用快照。
                        </p>
                      </div>

                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span>题库描述</span>
                          <span className="tabular-nums text-[0.6875rem] text-slate-400">
                            {(listing.description || '').length}/300
                          </span>
                        </div>
                        <textarea
                          maxLength={300}
                          rows={3}
                          value={listing.description}
                          onChange={event => onListingChange(prev => ({ ...prev, description: event.target.value }))}
                          placeholder="简要介绍题库来源、适用课程或更新情况"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                        />
                      </label>

                      <ToggleSwitch
                        checked={listing.listed}
                        onChange={checked =>
                          onListingChange(prev => ({
                            ...prev,
                            listed: checked,
                            trialEnabled: checked && prev.trialEnabled,
                          }))
                        }
                        label="在题库广场公开展示"
                        description="开启后其他用户可在题库广场看到简介和获取方式，完整题目仍需邀请码解锁。"
                      />

                      {listing.listed && (
                        <div className="space-y-3 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                          <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                            <div className="mb-1.5 flex items-center justify-between">
                              <span>公开创建者署名</span>
                              <span className="tabular-nums text-[0.6875rem] text-slate-400">
                                {(listing.creatorLabel || '').length}/60
                              </span>
                            </div>
                            <input
                              maxLength={60}
                              value={listing.creatorLabel}
                              onChange={event => onListingChange(prev => ({ ...prev, creatorLabel: event.target.value }))}
                              placeholder="展示在题库广场的署名"
                              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                            />
                          </label>

                          <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                            <div className="mb-1.5 flex items-center justify-between">
                              <span>邀请码获取说明</span>
                              <span className="tabular-nums text-[0.6875rem] text-slate-400">
                                {(listing.contact || '').length}/300
                              </span>
                            </div>
                            <textarea
                              maxLength={300}
                              rows={2}
                              value={listing.contact}
                              onChange={event => onListingChange(prev => ({ ...prev, contact: event.target.value }))}
                              placeholder="请联系某某获取邀请码（该说明将公开）"
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                            />
                          </label>

                          <ToggleSwitch
                            checked={listing.trialEnabled}
                            onChange={checked => onListingChange(prev => ({ ...prev, trialEnabled: checked }))}
                            label="开放固定 30 题免费试用"
                            description="让未解锁用户在广场直接体验部分题目，解锁后自动衔接学习进度。"
                          />

                          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                            <Info size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                            <span>
                              首次开启时按章节分散随机抽取 30 题（不足则为全部），抽取后永久固定，公开试用题可能被他人保存。关闭、重开或更新原题库均不更换快照，不提供重新抽取。其余正文始终需要授权。
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={savingListing}
                          onClick={onSaveListing}
                          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                        >
                          {savingListing && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                          {savingListing ? '正在保存…' : '保存展示设置'}
                        </button>
                      </div>
                    </section>
                  )}

                  <details className="group rounded-2xl border border-red-200/80 bg-red-50/40 p-4 dark:border-red-900/40 dark:bg-red-950/20">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold text-red-700 dark:text-red-400 [&::-webkit-details-marker]:hidden">
                      <span className="inline-flex items-center gap-2">
                        <AlertTriangle size={15} aria-hidden="true" />
                        危险操作
                      </span>
                      <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className="transition-transform duration-200 group-open:rotate-180"
                      />
                    </summary>
                    <div className="mt-3 space-y-3 border-t border-red-200/60 pt-3 dark:border-red-900/40">
                      <p className="text-xs leading-relaxed text-red-700/85 dark:text-red-300/85">
                        删除后题库不可恢复，所有受邀用户将无法继续读取，且关联的云端学习进度与答题历史将被清理。
                      </p>
                      <button
                        type="button"
                        onClick={onDeleteBank}
                        disabled={busyId === 'delete'}
                        className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50 dark:border-red-800/70 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        {busyId === 'delete' ? '正在删除…' : '删除题库'}
                      </button>
                    </div>
                  </details>
                </div>
              )}
            </>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950/40 sm:px-6">
          <div className="min-w-0 flex-1 text-xs">
            {error ? (
              <p
                role="alert"
                className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-red-50 px-2.5 py-1 font-medium text-red-600 dark:bg-red-950/50 dark:text-red-300"
              >
                {error}
              </p>
            ) : notice ? (
              <p
                role="status"
                className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
              >
                {notice}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl border border-slate-200/80 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            完成
          </button>
        </footer>
      </div>
    </dialog>
  );
}
