#!/usr/bin/env bash
#
# The gate. Runs against the public/ directory that is about to become the
# deploy, so a broken build stops here rather than after it has replaced the
# live site.
#
# Three checks, in increasing cost:
#   1. Hugo builds, and Pagefind indexes the result.
#   2. Every internal link resolves, every external link opens in a new tab,
#      and every URL in data/ answers. --remote is what catches a download
#      button pointing at an artifact that does not exist.
#   3. The browser half: search, the menus, the table of contents — all of
#      which fail silently, with a 200 and a full-looking page.
#
# Usage: ./test.sh [--fast]     --fast skips the network half of the links check
set -euo pipefail
cd "$(dirname "$0")"

FAST=""
[[ "${1:-}" == "--fast" ]] && FAST=1

# A running `hugo server` keeps REWRITING public/ with livereload-injected
# copies, so cleaning first is not enough — it would race this build and the
# checks would grade its output. Refuse rather than kill it: the server is
# somebody's open browser tab, and stopping it silently is worse than saying so.
if pgrep -f 'hugo server' >/dev/null 2>&1; then
  echo "A 'hugo server' is running, and it writes into public/ — this build would" >&2
  echo "race it and the checks would grade the server's output instead." >&2
  echo >&2
  echo "  pkill -f 'hugo server'   then re-run ./test.sh" >&2
  exit 1
fi

# From scratch, always: a stale directory from an earlier layout keeps serving
# pages that no longer have a source.
echo "==> Building"
rm -rf public resources
hugo --gc --minify

echo "==> Building the search index"
npx -y pagefind@1 --site public

echo "==> Checking links"
if [[ -n "$FAST" ]]; then
  node tests/links.mjs
else
  node tests/links.mjs --remote
fi

echo "==> Browser checks"
npx playwright test --config tests/e2e/playwright.config.mjs

echo
echo "All checks passed."
