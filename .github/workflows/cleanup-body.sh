#!/usr/bin/env bash
# Classify branches against grok/launch-20261007.
# Delete mode removes only names listed in delete-list.txt, and only after
# a fresh check that each tip is already inside the live branch.
# This does not change the live branch, so it does not deploy the site.
set -u

MODE="${CLEANUP_MODE:-plan}"
OWNER="zenascapetown-code"
REPO="custom-nation-preview"
BASE="grok/launch-20261007"
SELF="cursor/branch-merge-check-2bf6"
RESULT="/tmp/branch-cleanup-result.txt"
SUGGEST="/tmp/suggested-deletes.txt"
: > "$RESULT"
: > "$SUGGEST"

say() {
  printf '%s\n' "$1" | tee -a "$RESULT"
}

gh_out() {
  local attempt=1
  local out
  while true; do
    if out=$("$@" 2>/tmp/gh-err.txt); then
      printf '%s' "$out"
      return 0
    fi
    if [ "$attempt" -ge 4 ] || ! grep -Eq 'HTTP 502|HTTP 503|HTTP 504|secondary rate limit' /tmp/gh-err.txt; then
      return 1
    fi
    sleep $((attempt * 3))
    attempt=$((attempt + 1))
  done
}

put_file() {
  local path="$1" message="$2" localfile="$3"
  local content sha
  content=$(base64 -w 0 "$localfile")
  sha=$(gh api "repos/${OWNER}/${REPO}/contents/${path}?ref=${SELF}" --jq .sha 2>/dev/null || true)
  if [ -n "$sha" ] && [ "$sha" != "null" ]; then
    gh api --method PUT "repos/${OWNER}/${REPO}/contents/${path}" \
      -f message="$message" \
      -f content="$content" \
      -f branch="$SELF" \
      -f sha="$sha" >/dev/null
  else
    gh api --method PUT "repos/${OWNER}/${REPO}/contents/${path}" \
      -f message="$message" \
      -f content="$content" \
      -f branch="$SELF" >/dev/null
  fi
}

publish() {
  put_file "branch-cleanup-result.txt" "[cleanup-result] record branch cleanup" "$RESULT" || return 1
  if [ -f /tmp/unused-code-report.txt ]; then
    put_file "unused-code-report.txt" "[cleanup-result] record unused code scan" /tmp/unused-code-report.txt || return 1
  fi
}

fail() {
  say "FAILED: $1"
  say "$2"
  publish || true
  exit 1
}

protected_name() {
  case "$1" in
    "$BASE"|"recover/launch-now-20260915-evening"|"main"|"cursor/merged-branch-cleanup-cf05"|"$SELF"|"cursor/clear-old-code-2bf6")
      return 0
      ;;
  esac
  return 1
}

sibling_name() {
  case "$1" in
    cursor/figma-layout-images-seo-d0e7|cursor/account-coming-soon-d0e7|cursor/page-audit-staff-menu-d0e7|cursor/xylo-square-tiles-d0e7|grok/figma-match-20261015)
      return 0
      ;;
  esac
  return 1
}

if [ "$MODE" != "plan" ] && [ "$MODE" != "delete" ]; then
  fail "(mode)" "CLEANUP_MODE must be plan or delete"
fi

live_sha=$(gh api "repos/${OWNER}/${REPO}/branches/${BASE}" --jq .commit.sha 2>/dev/null || true)
if [ -z "$live_sha" ] || [ "$live_sha" = "null" ]; then
  fail "(live branch)" "LIVE BRANCH MISSING BEFORE CLEANUP"
fi
say "LIVE BRANCH: ${BASE}"
say "LIVE SHA: ${live_sha}"
say "MODE: ${MODE}"

if ! heads=$(gh api --paginate "repos/${OWNER}/${REPO}/pulls?state=open&per_page=100" --jq ".[].head.ref" 2>/tmp/gh-err.txt); then
  say "Could not list open pull requests, so nothing was deleted."
  say "$(cat /tmp/gh-err.txt)"
  publish || true
  exit 1
fi
if [ -z "$heads" ]; then
  say "OPEN PULL REQUESTS: 0"
else
  say "OPEN PULL REQUESTS: $(printf '%s\n' "$heads" | sed '/^$/d' | wc -l | tr -d ' ')"
  printf '%s\n' "$heads" | sed '/^$/d' | while IFS= read -r ref; do
    say "OPEN HEAD: ${ref}"
  done
fi

if ! created_today=$(gh api --paginate "repos/${OWNER}/${REPO}/events?per_page=100" --jq '.[] | select(.type=="CreateEvent" and .payload.ref_type=="branch") | select(.created_at|startswith("2026-10-16")) | .payload.ref' 2>/tmp/gh-err.txt); then
  say "BRANCH CREATE EVENTS: unavailable, so today's new names are not given a special pass"
  created_today=""
fi

if [ "$MODE" = "plan" ]; then
  if ! gh_out gh api --paginate "repos/${OWNER}/${REPO}/branches?per_page=100" --jq '.[] | [.name, .commit.sha] | @tsv' > /tmp/branches.tsv; then
    fail "(list)" "could not list branches: $(cat /tmp/gh-err.txt)"
  fi
  say "BRANCH COUNT: $(wc -l < /tmp/branches.tsv | tr -d ' ')"

  while IFS="$(printf '\t')" read -r name sha; do
    [ -n "$name" ] || continue
    if ! printf '%s' "$name" | grep -Eq '^[A-Za-z0-9._/-]+$'; then
      fail "$name" "unexpected characters in the branch name; stopped before any delete"
    fi
    if protected_name "$name"; then
      say "KEEP: ${name}"
      continue
    fi
    if printf '%s\n' "$heads" | grep -Fxq "$name"; then
      say "KEEP: ${name} (open pull request)"
      continue
    fi
    if ! cmp=$(gh_out gh api "repos/${OWNER}/${REPO}/compare/${live_sha}...${sha}" --jq '[.ahead_by, .status] | @tsv'); then
      fail "$name" "could not compare with the live branch: $(cat /tmp/gh-err.txt)"
    fi
    ahead=${cmp%%$'\t'*}
    status=${cmp#*$'\t'}
    if sibling_name "$name"; then
      say "SIBLING: ${name} (status ${status}, ahead ${ahead})"
      continue
    fi
    if [ "$ahead" != "0" ] || { [ "$status" != "behind" ] && [ "$status" != "identical" ]; }; then
      say "UNMERGED: ${name} (${status}, ${ahead} commit(s) not in the live branch)"
      continue
    fi
    if ! dates=$(gh_out gh api "repos/${OWNER}/${REPO}/commits/${sha}" --jq '[.commit.author.date, .commit.committer.date] | @tsv'); then
      say "MERGED-UNDATED: ${name} ${sha}"
      continue
    fi
    committer=${dates#*$'\t'}
    if printf '%s\n' "$created_today" | grep -Fxq "$name" || printf '%s' "$committer" | grep -q '^2026-10-16'; then
      say "MERGED-TODAY: ${name} ${sha} ${committer}"
      continue
    fi
    say "MERGED: ${name} ${sha} ${committer}"
    printf '%s\n' "$name" >> "$SUGGEST"
  done < /tmp/branches.tsv

  say ""
  say "SUGGESTED DELETES: $(wc -l < "$SUGGEST" | tr -d ' ')"
  say "Nothing was deleted in this plan run."

  if ! node .github/workflows/scan-unused.mjs /tmp/unused-code-report.txt; then
    echo "CODE SCAN FAILED" > /tmp/unused-code-report.txt
    say "CODE SCAN FAILED"
  else
    say "CODE SCAN WROTE unused-code-report.txt"
  fi
  publish
  exit 0
fi

LIST=".github/workflows/delete-list.txt"
if [ ! -f "$LIST" ]; then
  say "NO DELETE LIST, so nothing was deleted."
  publish
  exit 0
fi

say "DELETING NAMES FROM THE LIST"
while IFS= read -r name || [ -n "$name" ]; do
  name=${name%%#*}
  name=$(printf '%s' "$name" | tr -d '[:space:]')
  [ -n "$name" ] || continue
  if protected_name "$name" || sibling_name "$name"; then
    fail "$name" "refused to delete a protected branch; nothing was deleted"
  fi
done < "$LIST"

deleted=0
while IFS= read -r name || [ -n "$name" ]; do
  name=${name%%#*}
  name=$(printf '%s' "$name" | tr -d '[:space:]')
  [ -n "$name" ] || continue
  if ! printf '%s' "$name" | grep -Eq '^[A-Za-z0-9._/-]+$'; then
    fail "$name" "unexpected characters in the delete list; stopped"
  fi
  if protected_name "$name" || sibling_name "$name"; then
    fail "$name" "refused to delete a protected branch"
  fi
  if printf '%s\n' "$heads" | grep -Fxq "$name"; then
    say "SKIP: ${name} (open pull request)"
    continue
  fi
  fresh=$(gh_out gh api "repos/${OWNER}/${REPO}/branches/${name}" --jq .commit.sha || true)
  if [ -z "$fresh" ] || [ "$fresh" = "null" ]; then
    say "ALREADY GONE: ${name}"
    continue
  fi
  if ! cmp=$(gh_out gh api "repos/${OWNER}/${REPO}/compare/${live_sha}...${fresh}" --jq '[.ahead_by, .status] | @tsv'); then
    fail "$name" "could not re-check the live branch: $(cat /tmp/gh-err.txt)"
  fi
  ahead=${cmp%%$'\t'*}
  status=${cmp#*$'\t'}
  if [ "$ahead" != "0" ] || { [ "$status" != "behind" ] && [ "$status" != "identical" ]; }; then
    say "SKIP: ${name} (no longer fully merged: ${status}, ${ahead})"
    continue
  fi
  if ! err=$(gh_out gh api --method DELETE "repos/${OWNER}/${REPO}/git/refs/heads/${name}"); then
    err=$(cat /tmp/gh-err.txt)
    if printf '%s' "$err" | grep -q 'Reference does not exist'; then
      say "ALREADY GONE: ${name}"
      continue
    fi
    fail "$name" "delete failed: ${err}"
  fi
  say "DELETED: ${name}"
  deleted=$((deleted + 1))
done < "$LIST"

if ! gh api "repos/${OWNER}/${REPO}/branches/${BASE}" --jq .name >/dev/null 2>&1; then
  fail "$BASE" "LIVE BRANCH MISSING AFTER DELETES"
fi
say "LIVE BRANCH STILL EXISTS: ${BASE}"
say "DELETED COUNT: ${deleted}"
publish
