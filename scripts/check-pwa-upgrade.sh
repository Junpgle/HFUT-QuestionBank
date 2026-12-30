#!/usr/bin/env bash
# Run against already built candidate dist; never contact production APIs from the browser.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"
candidate=$(git rev-parse HEAD)
new_version=$(node -p 'require("./hfut-quiz_cf/package.json").version')
base_ref=""
# Prefer the actual current production commit if the deploy workflow provides it.
if [[ -n "${PWA_BASE_SHA:-}" && "$PWA_BASE_SHA" != "$candidate" ]]; then
  git cat-file -e "$PWA_BASE_SHA^{commit}"
  base_ref="$PWA_BASE_SHA"
else
  # Release tags can be outside the checked-out commit's ancestry after a history
  # rewrite or when a PR run uses an older merge snapshot. The upgrade test needs
  # a real released build, not necessarily an ancestor. Never pick a newer tag.
  tags=$(git tag --list 'v*' --sort=-version:refname)
  while IFS= read -r tag; do
    [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || continue
    old_tag_version="${tag#v}"
    [[ "$(printf '%s\n%s\n' "$old_tag_version" "$new_version" | sort -V | tail -n 1)" == "$new_version" ]] || continue
    tag_sha=$(git rev-parse --verify "$tag^{commit}") || continue
    [[ "$tag_sha" != "$candidate" ]] || continue
    # Exclude inconsistent tags and snapshots without the frontend build files.
    tag_package=$(git show "$tag_sha:hfut-quiz_cf/package.json" 2>/dev/null) || continue
    tag_version=$(node -e 'try { process.stdout.write(JSON.parse(require("fs").readFileSync(0,"utf8")).version) } catch { process.exit(1) }' <<< "$tag_package") || continue
    [[ "$tag_version" == "$old_tag_version" ]] || continue
    git cat-file -e "$tag_sha:hfut-quiz_cf/package-lock.json" 2>/dev/null || continue
    base_ref="$tag"
    if ! git merge-base --is-ancestor "$tag_sha" "$candidate"; then
      echo "::notice::Using released tag $tag outside candidate ancestry as PWA baseline" >&2
    fi
    break
  done <<< "$tags"
fi
if [[ -z "$base_ref" ]]; then
  echo "::error::No valid previous release at or below $new_version available for PWA upgrade test" >&2
  exit 1
fi
# This option runs only the selection logic for isolated regression tests.
if [[ "${1:-}" == "--baseline-only" ]]; then
  printf '%s\n' "$base_ref"
  exit 0
fi
work=$(mktemp -d)
trap 'git worktree remove --force "$work/previous" 2>/dev/null || true; rm -rf "$work"; rm -f "$root/hfut-quiz_cf/tests/pwa-upgrade-ci.mjs"' EXIT
git worktree add --detach "$work/previous" "$base_ref"
old_version=$(node -p 'require(process.argv[1]).version' "$work/previous/hfut-quiz_cf/package.json")
echo "PWA upgrade baseline: $base_ref ($old_version) -> $candidate ($new_version)"
(
  cd "$work/previous/hfut-quiz_cf"
  npm ci --no-audit --no-fund
  VITE_QBANK_PREVIEW=false npm run build
)
test -f hfut-quiz_cf/dist/sw.js
test -f "$work/previous/hfut-quiz_cf/dist/sw.js"
# 仅保留上一次干净构建的分包，供未刷新的标签页继续按原 URL 加载。
# 在生成新 SW 后复制，避免旧文件进入新版预缓存，也不覆盖当前文件。
previous_assets="$work/previous/hfut-quiz_cf/dist/assets"
for asset in "$previous_assets"/*.js "$previous_assets"/*.css; do
  [[ -f "$asset" ]] || continue
  target="hfut-quiz_cf/dist/assets/${asset##*/}"
  if [[ ! -e "$target" ]]; then
    cp "$asset" "$target"
  fi
done
mkdir -p hfut-quiz_cf/tests
cp "${PWA_TEST_SCRIPT:-$root/hfut-quiz_cf/tests/pwa-upgrade.mjs}" hfut-quiz_cf/tests/pwa-upgrade-ci.mjs
cd hfut-quiz_cf
# Only historical tags predating the direct error-page button omit this assertion.
require_refresh=true
if ! grep -q 'forceAppReload' src/components/RouteFallbacks.jsx; then
  require_refresh=false
fi
node tests/pwa-upgrade-ci.mjs "$work/previous/hfut-quiz_cf/dist" "$root/hfut-quiz_cf/dist" "$old_version" "$new_version" "$require_refresh"
