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

# The same site, built as if it were served from a subdirectory — which is what
# GitHub Pages does for a project site, and what the deploy actually passes
# through --baseURL. It is a separate pass because a whole class of bug is
# invisible at the root: `relURL` leaves a LEADING SLASH alone, so every
# hand-written "/downloads/" link worked locally and 404'd on the deploy. The
# first push to the payara org repo failed on exactly that.
echo "==> Checking links again, as a project site"
rm -rf public resources
hugo --gc --minify --baseURL "https://example.github.io/project-path/" >/dev/null
npx -y pagefind@1 --site public >/dev/null
node tests/links.mjs
SITE_PORT=8124 npx playwright test --config tests/e2e/playwright.config.mjs --grep "renders|social card|index exists"

# Leave public/ as the real build rather than the rehearsal.
echo "==> Rebuilding"
rm -rf public resources
hugo --gc --minify >/dev/null
npx -y pagefind@1 --site public >/dev/null

echo
echo "All checks passed."
