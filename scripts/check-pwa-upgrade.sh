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
  while IFS= read -r tag; do
    [[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || continue
    [[ "$(git rev-parse "$tag^{commit}")" != "$candidate" ]] || continue
    base_ref="$tag"
    break
  done < <(git tag --merged HEAD --sort=-version:refname)
fi
if [[ -z "$base_ref" ]]; then
  echo "::error::No previous version available for PWA upgrade test"
  exit 1
fi
work=$(mktemp -d)
trap 'git worktree remove --force "$work/previous" 2>/dev/null || true; rm -rf "$work"; rm -f "$root/hfut-quiz_cf/tests/pwa-upgrade-ci.mjs"' EXIT
git worktree add --detach "$work/previous" "$base_ref"
old_version=$(node -p "require('$work/previous/hfut-quiz_cf/package.json').version")
echo "PWA upgrade baseline: $base_ref ($old_version) -> $candidate ($new_version)"
(
  cd "$work/previous/hfut-quiz_cf"
  npm ci --no-audit --no-fund
  VITE_QBANK_PREVIEW=false npm run build
)
test -f hfut-quiz_cf/dist/sw.js
test -f "$work/previous/hfut-quiz_cf/dist/sw.js"
mkdir -p hfut-quiz_cf/tests
cp "${PWA_TEST_SCRIPT:-$root/hfut-quiz_cf/tests/pwa-upgrade.mjs}" hfut-quiz_cf/tests/pwa-upgrade-ci.mjs
cd hfut-quiz_cf
# Only historical tags predating the direct error-page button omit this assertion.
require_refresh=true
if ! grep -q 'forceAppReload' src/components/RouteFallbacks.jsx; then
  require_refresh=false
fi
node tests/pwa-upgrade-ci.mjs "$work/previous/hfut-quiz_cf/dist" "$root/hfut-quiz_cf/dist" "$old_version" "$new_version" "$require_refresh"
