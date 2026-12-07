#!/usr/bin/env bash
# 在可信 main 工作流中运行，不直接推送 main。
set -euo pipefail
kind="$1"; title="$2"; shift 2
if [[ ! "$kind" =~ ^[a-z0-9-]+$ ]]; then
  echo "Invalid kind: $kind" >&2
  exit 1
fi
if git diff --quiet -- "$@"; then
  echo '文档已是最新。'
  exit 0
fi
prefix="automation/${kind}-"
existing=$(gh pr list --repo "$GITHUB_REPOSITORY" --base main --state open --limit 100 --json headRefName,number --jq ".[] | select(.headRefName | startswith(\"$prefix\")) | .number")
if [ -n "$existing" ]; then
  echo "已有待审核的文档 PR: $existing"
  exit 0
fi
branch="${prefix}${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
git config user.name 'qbank-docs[bot]'
git config user.email 'qbank-docs[bot]@users.noreply.github.com'
git switch -c "$branch"
git add -- "$@"
git commit -m "$title"
git push origin "HEAD:refs/heads/$branch"
gh pr create --repo "$GITHUB_REPOSITORY" --base main --head "$branch" \
  --title "$title" --body '由可信 main 工作流自动生成；请核对文档差异后合并。'
