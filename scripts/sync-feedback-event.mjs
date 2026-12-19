import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extractFeedbackId, filterMaintainerReplies, isFeedbackBotAuthor } from './site-feedback.mjs';

const secret = process.env.QBANK_CORRECTION_SECRET;
const eventPath = process.env.GITHUB_EVENT_PATH;
const repo = process.env.GITHUB_REPOSITORY || 'Junpgle/HFUT-QuestionBank';

if (!secret || !process.env.GH_TOKEN || !eventPath) {
  throw Error('Feedback reply sync environment missing');
}

// Use the already-enabled Workers hostname: zone-level Bot Fight Mode can challenge CI.
const apiUrl = 'https://hfut-backend.a674155783.workers.dev/api/feedback-jobs';

const event = JSON.parse(readFileSync(eventPath, 'utf8'));
const issue = event?.issue;
if (!issue || issue.pull_request) {
  console.log('Not an issue event; skipping.');
  process.exit(0);
}
if (!isFeedbackBotAuthor(issue.user?.login)) {
  console.log('Issue #' + issue.number + ' was not created by github-actions[bot]; skipping.');
  process.exit(0);
}

const feedbackId = extractFeedbackId(issue.body);
if (!feedbackId) {
  console.log('Issue #' + issue.number + ' has no qbank-feedback-id marker; skipping.');
  process.exit(0);
}

const issueNumber = Number(issue.number);
if (!Number.isSafeInteger(issueNumber) || issueNumber <= 0) {
  throw Error('Invalid issue number');
}

const state = issue.state === 'closed' ? 'closed' : 'open';
const rawPages = execFileSync(
  'gh',
  ['api', '--paginate', '--slurp', `repos/${repo}/issues/${issueNumber}/comments?per_page=100`],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 }
).trim();
const pages = JSON.parse(rawPages || '[]');
const comments = Array.isArray(pages) ? pages.flat() : [];
const replies = filterMaintainerReplies(comments);

const response = await fetch(apiUrl, {
  method: 'POST',
  headers: {
    Authorization: 'Bearer ' + secret,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    action: 'sync_issue',
    id: feedbackId,
    issueNumber,
    state,
    replies,
  }),
  redirect: 'error',
  signal: AbortSignal.timeout(30000),
});

if (!response.ok) {
  throw Error(
    'Feedback reply sync failed: ' + response.status +
    '; cf-ray=' + (response.headers.get('cf-ray') || 'none') +
    '; cf-mitigated=' + (response.headers.get('cf-mitigated') || 'none')
  );
}

const result = await response.json();
console.log(
  `Synced feedback ${feedbackId} from issue #${issueNumber}: state=${state}, replies=${replies.length}, updated=${Boolean(result?.updated)}`
);
