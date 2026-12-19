import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { feedbackMarker, filterMaintainerReplies, formatFeedbackIssue, isFeedbackBotAuthor, latestReplyTimestamp, parseIssueNumberFromUrl } from './site-feedback.mjs';

const secret = process.env.QBANK_CORRECTION_SECRET;
const repo = process.env.GITHUB_REPOSITORY || 'Junpgle/HFUT-QuestionBank';
if (!secret || !process.env.GH_TOKEN) throw Error('Feedback job secrets missing');

// Use the already-enabled Workers hostname: zone-level Bot Fight Mode can challenge CI.
const apiUrl = 'https://hfut-backend.a674155783.workers.dev/api/feedback-jobs';

async function api(body) {
  const r = await fetch(apiUrl, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) {
    throw Error(
      'Feedback queue request failed: ' + r.status +
      '; cf-ray=' + (r.headers.get('cf-ray') || 'none') +
      '; cf-mitigated=' + (r.headers.get('cf-mitigated') || 'none') +
      '; content-type=' + (r.headers.get('content-type') || 'unknown')
    );
  }
  return r.json();
}

const gh = args => execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 }).trim();
const mark = (ids, status, issueNumber) => api({ action: 'status', ids, status, ...(issueNumber ? { issueNumber } : {}) });

function findExistingIssue(id) {
  const marker = feedbackMarker(id);
  const raw = gh(['issue', 'list', '--state', 'all', '--author', 'app/github-actions', '--search', `"qbank-feedback-id:${id}" in:body`, '--limit', '10', '--json', 'number,state,body,author']);
  const list = JSON.parse(raw || '[]');
  return list.find(item => isFeedbackBotAuthor(item?.author?.login) && typeof item?.body === 'string' && item.body.includes(marker)) || null;
}

function createIssueWithFallback(formatted) {
  const dir = mkdtempSync(join(tmpdir(), 'qbank-feedback-'));
  try {
    const bodyFile = join(dir, 'body.md');
    writeFileSync(bodyFile, formatted.body);
    try {
      const url = gh(['issue', 'create', '--title', formatted.title, '--body-file', bodyFile, ...formatted.labels.flatMap(label => ['--label', label])]);
      const number = parseIssueNumberFromUrl(url);
      if (!number) throw Error('Could not parse created issue number');
      return number;
    } catch (err) {
      const stderr = String(err?.stderr || err?.message || '');
      if (!/label/i.test(stderr)) throw err;
      // 仓库缺少预设标签时退回无标签创建，避免丢失用户反馈。
      const url = gh(['issue', 'create', '--title', formatted.title, '--body-file', bodyFile]);
      const number = parseIssueNumberFromUrl(url);
      if (!number) throw Error('Could not parse created issue number (no-label retry)');
      return number;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function processRow(row, batchKey) {
  const existing = findExistingIssue(row.id);
  if (existing) {
    const nextStatus = existing.state === 'CLOSED' ? 'closed' : 'open';
    await mark([row.id], nextStatus, existing.number);
    return;
  }
  const check = await api({ action: 'check', ids: [row.id], batch: batchKey });
  if (!Array.isArray(check?.active) || !check.active.includes(row.id)) {
    console.log('Skipping withdrawn feedback:', row.id);
    return;
  }
  try {
    const issueNumber = createIssueWithFallback(formatFeedbackIssue(row));
    await mark([row.id], 'open', issueNumber);
    console.log('Created feedback issue #' + issueNumber + ' for ' + row.id);
  } catch (err) {
    console.error('Failed to create issue for ' + row.id + ':', err?.message || err);
    await mark([row.id], 'failed');
  }
}

const response = await api();
if (!Array.isArray(response.items)) throw Error('Invalid feedback queue response');
const items = response.items;
console.log('Authenticated feedback queue connection successful. Queue entries: ' + items.length);

// 1. 同步已公开 Issue 的关闭状态与维护者公开回复（定时兜底）
for (const row of items.filter(r => r.status === 'open' && Number.isSafeInteger(r.issue_number) && r.issue_number > 0)) {
  try {
    const view = JSON.parse(gh(['issue', 'view', String(row.issue_number), '--json', 'number,state']));
    const nextState = view?.state === 'CLOSED' ? 'closed' : 'open';
    const rawPages = gh(['api', '--paginate', '--slurp', `repos/${repo}/issues/${row.issue_number}/comments?per_page=100`]);
    const pages = JSON.parse(rawPages || '[]');
    const comments = Array.isArray(pages) ? pages.flat() : [];
    const replies = filterMaintainerReplies(comments);
    const latestReplyAt = latestReplyTimestamp(replies);

    if (
      nextState !== row.status ||
      replies.length !== Number(row.reply_count || 0) ||
      latestReplyAt !== (row.latest_reply_at || null)
    ) {
      await api({
        action: 'sync_issue',
        id: row.id,
        issueNumber: row.issue_number,
        state: nextState,
        replies,
      });
      console.log(`Reconciled issue #${row.issue_number}: state=${nextState}, replies=${replies.length}`);
    }
  } catch (err) {
    console.warn('Could not reconcile issue #' + row.issue_number + ':', err?.message || err);
  }
}

// 2. 恢复中断的 processing 条目（幂等去重）
for (const row of items.filter(r => r.status === 'processing')) {
  await processRow(row, row.batch_key);
}

// 3. 认领并处理最多 10 条 pending 反馈
const pending = items.filter(r => r.status === 'pending').slice(0, 10);
if (pending.length) {
  const batch = pending[0].id;
  const claimed = await api({ action: 'claim', ids: pending.map(r => r.id), batch });
  for (const row of claimed.items || []) {
    await processRow(row, batch);
  }
}
