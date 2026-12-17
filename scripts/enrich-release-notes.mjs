import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const CHANGELOG_PATH = 'hfut-quiz_cf/CHANGELOG.md';
const RELEASE_BRANCH_PREFIX = 'release-please--branches--main--components--hfut-quiz';
const CATEGORY_ORDER = [
  '新功能',
  '问题修复',
  '性能优化',
  '界面与交互',
  '功能优化',
  '文档更新',
  '工程与维护',
  '其他改动'
];
const TYPE_CATEGORY = {
  feat: '新功能',
  fix: '问题修复',
  perf: '性能优化',
  style: '界面与交互',
  refactor: '功能优化',
  docs: '文档更新',
  revert: '问题修复',
  ci: '工程与维护',
  build: '工程与维护',
  test: '工程与维护',
  chore: '工程与维护'
};

export function classifyCommitSubject(subject) {
  const text = String(subject || '').trim();
  const match = text.match(/^([a-z][a-z0-9-]*)(?:\([^\r\n)]+\))?(!)?(?::|：)\s*(.+)$/i);
  const type = match?.[1]?.toLowerCase() || '';
  return {
    type,
    category: TYPE_CATEGORY[type] || '其他改动'
  };
}

export function collectDirectCommits(commits) {
  const seen = new Set();
  return (Array.isArray(commits) ? commits : []).filter(commit => {
    const sha = String(commit?.sha || '');
    if (!sha || seen.has(sha)) return false;
    seen.add(sha);
    if (/^chore\(main\): release\s/i.test(commit.subject || '') || /^docs\(release\): include direct main commits/i.test(commit.subject || '')) return false;
    const affectsFrontend = (commit.files || []).some(file =>
      String(file).startsWith('hfut-quiz_cf/') && String(file) !== CHANGELOG_PATH
    );
    const belongsToPullRequest = (commit.associatedPullRequests || []).length > 0;
    return affectsFrontend && !belongsToPullRequest;
  });
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function renderDirectCommitsBlock(version, commits) {
  if (!version || !Array.isArray(commits) || commits.length === 0) return '';
  const grouped = new Map(CATEGORY_ORDER.map(category => [category, []]));
  for (const commit of commits) {
    const category = classifyCommitSubject(commit.subject).category;
    const subject = String(commit.subject || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    const sha = String(commit.sha || '').trim();
    if (!subject || !sha) continue;
    const url = commit.url || `https://github.com/${commit.repository || 'Junpgle/HFUT-QuestionBank'}/commit/${sha}`;
    const author = String(commit.author || '').trim();
    grouped.get(category).push(`* ${subject} ([${sha.slice(0, 7)}](${url}))${author ? ` — ${author}` : ''}`);
  }
  const sections = CATEGORY_ORDER
    .filter(category => grouped.get(category).length > 0)
    .map(category => `#### ${category}\n\n${grouped.get(category).join('\n')}`);
  if (!sections.length) return '';
  return [
    `<!-- qbank-direct-commits:${version}:start -->`,
    '### 直接提交',
    '',
    sections.join('\n\n'),
    `<!-- qbank-direct-commits:${version}:end -->`
  ].join('\n');
}

export function replaceDirectCommitsSection(markdown, version, commits) {
  const startMarker = '<!-- qbank-direct-commits:' + version + ':start -->';
  const endMarker = '<!-- qbank-direct-commits:' + version + ':end -->';
  const markerPattern = new RegExp('\\n?' + escapeRegExp(startMarker) + '[\\s\\S]*?' + escapeRegExp(endMarker) + '\\n?', 'g');
  const original = String(markdown || '');
  const block = renderDirectCommitsBlock(version, commits);
  if (!block && !original.includes(startMarker)) return original;
  // Restrict edits to this version even if it lacks a generated comparison footer.
  const headingPattern = new RegExp('^##\\s+\\[?' + escapeRegExp(version) + '(?:\\]|\\s|$)', 'm');
  const heading = headingPattern.exec(original);
  const from = heading ? heading.index : 0;
  const nextHeading = heading ? /^##\s+(?:\[?\d+\.\d+\.\d+\b|Changelog\s*$)/m.exec(original.slice(from + heading[0].length)) : null;
  const to = nextHeading ? from + heading[0].length + nextHeading.index : original.length;
  const prefix = original.slice(0, from), suffix = original.slice(to);
  const cleaned = original.slice(from, to).replace(markerPattern, '').trimEnd();
  if (!block) return prefix + cleaned + (suffix ? '\n\n' : '\n') + suffix;
  let insertAt = cleaned.indexOf('**Full Changelog**:');
  if (insertAt < 0) insertAt = cleaned.indexOf('\n---\nThis PR was generated with');
  const section = insertAt < 0
    ? cleaned + '\n\n' + block
    : cleaned.slice(0, insertAt).trimEnd() + '\n\n' + block + '\n\n' + cleaned.slice(insertAt).trimStart();
  return prefix + section + (suffix ? '\n\n' : '\n') + suffix;
}

export function previousReleaseTag(body, version) {
  const match = String(body || '').match(/\/compare\/(v\d+\.\d+\.\d+)\.\.\.(v\d+\.\d+\.\d+)(?:\b|$)/);
  return match && match[2] === 'v' + version ? match[1] : '';
}

function git(args) {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message;
    throw new Error(`git ${args.join(' ')} failed: ${detail}`);
  }
}

function getCommitsSinceTag(tag, head) {
  const raw = git(['log', '--reverse', '--no-merges', '--format=%H%x1f%s%x1f%an', `${tag}..${head}`]).trim();
  if (!raw) return [];
  return raw.split(/\r?\n/).map(line => {
    const [sha, subject, author] = line.split('\x1f');
    return {sha, subject, author};
  }).filter(commit => commit.sha && commit.subject);
}

async function githubRequest(repo, token, path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'qbank-release-notes',
      ...(options.headers || {})
    }
  });
  const raw = await response.text();
  if (!response.ok) {
    throw new Error(`GitHub API ${options.method || 'GET'} ${path} failed (${response.status}): ${raw.slice(0, 1200)}`);
  }
  return raw ? JSON.parse(raw) : null;
}

function releaseVersionFromPr(pr) {
  const source = `${pr?.title || ''}\n${pr?.body || ''}`;
  return source.match(/\brelease\s+v?(\d+\.\d+\.\d+)\b/i)?.[1]
    || source.match(/^##\s+(\d+\.\d+\.\d+)\b/m)?.[1]
    || '';
}

async function directCommitsBetween(repo, token, baseTag, head) {
  const candidates = getCommitsSinceTag(baseTag, head);
  const directCommits = [];
  for (const commit of candidates) {
    const files = git(['diff-tree', '--root', '--no-commit-id', '--name-only', '-r', commit.sha])
      .split(/\r?\n/).filter(Boolean);
    if (!collectDirectCommits([{...commit, files}]).length) continue;
    const associatedPullRequests = await githubRequest(repo, token, `/commits/${commit.sha}/pulls?per_page=100`);
    directCommits.push({...commit, files, associatedPullRequests, repository: repo, url: `https://github.com/${repo}/commit/${commit.sha}`});
  }
  const selected = collectDirectCommits(directCommits);
  return {candidates, selected};
}

async function enrichPublishedReleases(repo, token, currentVersion) {
  // Backfill the two known regressions; also verify every currently published version.
  const tags = [...new Set(['v6.13.3', 'v6.14.0', 'v' + currentVersion])];
  for (const tag of tags) {
    if (!git(['tag', '--list', tag]).trim()) {
      if (tag === 'v' + currentVersion) {
        console.log('Current manifest version is not tagged yet: ' + tag);
        continue;
      }
      throw new Error('Missing historical tag: ' + tag);
    }
    const version = tag.slice(1);
    const release = await githubRequest(repo, token, '/releases/tags/' + tag);
    if (!release || release.draft || release.prerelease) throw new Error('Expected a published stable release: ' + tag);
    const baseTag = previousReleaseTag(release.body, version)
      || git(['describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*', tag + '^']).trim();
    git(['merge-base', '--is-ancestor', baseTag, tag]);
    const {candidates, selected} = await directCommitsBetween(repo, token, baseTag, tag);
    const body = replaceDirectCommitsSection(release.body || '', version, selected);
    if (body !== (release.body || '')) {
      const updated = await githubRequest(repo, token, '/releases/' + release.id, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({body})
      });
      if (updated?.body !== body) throw new Error('Release note verification failed for ' + tag);
    }
    console.log(tag + ': verified ' + selected.length + ' direct frontend commits from ' + candidates.length + ' candidates.');
  }
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const head = process.env.GITHUB_SHA || 'HEAD';
  if (!repo || !token) throw new Error('GITHUB_REPOSITORY and GH_TOKEN are required.');

  const manifest = JSON.parse(readFileSync('.release-please-manifest.json', 'utf8'));
  const currentVersion = manifest['hfut-quiz_cf'];
  if (!currentVersion) throw new Error('Missing hfut-quiz_cf version in .release-please-manifest.json.');
  if (process.argv.includes('--published')) {
    await enrichPublishedReleases(repo, token, currentVersion);
    return;
  }
  const baseTag = `v${currentVersion}`;
  const releasePrs = await githubRequest(repo, token, '/pulls?state=open&base=main&per_page=100');
  const releasePr = (releasePrs || []).find(pr =>
    pr.head?.ref?.startsWith(RELEASE_BRANCH_PREFIX)
    && pr.head?.repo?.full_name === repo
  );
  if (!releasePr) {
    console.log('No open Qbank Release Please PR found; direct-commit enrichment skipped.');
    return;
  }

  const version = releaseVersionFromPr(releasePr);
  if (!version) throw new Error(`Could not determine release version from PR #${releasePr.number}.`);

  const {candidates, selected} = await directCommitsBetween(repo, token, baseTag, head);
  const nextBody = replaceDirectCommitsSection(releasePr.body || '', version, selected);
  const filePath = CHANGELOG_PATH.split('/').map(encodeURIComponent).join('/');
  const file = await githubRequest(repo, token, `/contents/${filePath}?ref=${encodeURIComponent(releasePr.head.ref)}`);
  if (!file?.sha || !file?.content) throw new Error(`Could not read ${CHANGELOG_PATH} from ${releasePr.head.ref}.`);
  const currentChangelog = Buffer.from(file.content.replace(/\s/g, ''), 'base64').toString('utf8');
  const nextChangelog = replaceDirectCommitsSection(currentChangelog, version, selected);

  if (nextChangelog !== currentChangelog) {
    await githubRequest(repo, token, `/contents/${filePath}`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        message: `docs(release): include direct main commits in ${version}`,
        content: Buffer.from(nextChangelog, 'utf8').toString('base64'),
        sha: file.sha,
        branch: releasePr.head.ref
      })
    });
    console.log(`Updated ${CHANGELOG_PATH} on ${releasePr.head.ref}.`);
  }

  if (nextBody !== (releasePr.body || '')) {
    await githubRequest(repo, token, `/pulls/${releasePr.number}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({body: nextBody})
    });
    console.log(`Updated release PR #${releasePr.number} description.`);
  }

  const counts = Object.fromEntries(CATEGORY_ORDER.map(category => [category, selected.filter(commit => classifyCommitSubject(commit.subject).category === category).length]).filter(([, count]) => count));
  console.log(`Release ${version}: scanned ${candidates.length} commits; included ${selected.length} direct frontend commits.`);
  console.log(JSON.stringify(counts));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
