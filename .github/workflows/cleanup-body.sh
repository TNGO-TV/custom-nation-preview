#!/usr/bin/env bash
# Classify branches against grok/launch-20261007.
# Delete mode removes only branches whose tip is already inside that branch.
set -u

MODE="${CLEANUP_MODE:-plan}"
OWNER="zenascapetown-code"
REPO="custom-nation-preview"
BASE="grok/launch-20261007"
SELF="cursor/merged-branch-cleanup-cf05"
RESULT="/tmp/branch-cleanup-result.txt"
: > "$RESULT"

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

publish() {
  local content sha
  content=$(base64 -w 0 "$RESULT")
  sha=$(gh api "repos/${OWNER}/${REPO}/contents/branch-cleanup-result.txt?ref=${SELF}" --jq .sha 2>/dev/null || true)
  if [ -n "$sha" ] && [ "$sha" != "null" ]; then
    gh api --method PUT "repos/${OWNER}/${REPO}/contents/branch-cleanup-result.txt" \
      -f message="[cleanup-result] record branch cleanup" \
      -f content="$content" \
      -f branch="$SELF" \
      -f sha="$sha" >/dev/null
  else
    gh api --method PUT "repos/${OWNER}/${REPO}/contents/branch-cleanup-result.txt" \
      -f message="[cleanup-result] record branch cleanup" \
      -f content="$content" \
      -f branch="$SELF" >/dev/null
  fi
}

fail() {
  say "FAILED: $1"
  say "$2"
  publish || true
  exit 1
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
  say "Could not list open pull requests, so nothing was deleted and auto-delete was left off."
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

created_today=$(gh api --paginate "repos/${OWNER}/${REPO}/events?per_page=100" --jq '.[] | select(.type=="CreateEvent" and .payload.ref_type=="branch") | select((.created_at|startswith("2026-10-14")) or (.created_at|startswith("2026-10-15"))) | .payload.ref' 2>/dev/null || true)

if ! gh_out gh api --paginate "repos/${OWNER}/${REPO}/branches?per_page=100" --jq '.[] | [.name, .commit.sha] | @tsv' > /tmp/branches.tsv; then
  fail "(list)" "could not list branches: $(cat /tmp/gh-err.txt)"
fi
say "BRANCH COUNT: $(wc -l < /tmp/branches.tsv | tr -d ' ')"

: > /tmp/merged.tsv
kept=0
today_n=0
unmerged_n=0
merged_n=0

while IFS="$(printf '\t')" read -r name sha; do
  [ -n "$name" ] || continue
  if ! printf '%s' "$name" | grep -Eq '^[A-Za-z0-9._/-]+$'; then
    fail "$name" "unexpected characters in the branch name; stopped before any delete"
  fi
  case "$name" in
    "$BASE"|"recover/launch-now-20260915-evening"|"main"|"$SELF")
      say "KEEP: ${name}"
      kept=$((kept + 1))
      continue
      ;;
  esac
  if printf '%s\n' "$heads" | grep -Fxq "$name"; then
    say "KEEP: ${name}"
    kept=$((kept + 1))
    continue
  fi
  if ! cmp=$(gh_out gh api "repos/${OWNER}/${REPO}/compare/${live_sha}...${sha}" --jq '[.ahead_by, .status] | @tsv'); then
    fail "$name" "could not compare with the live branch: $(cat /tmp/gh-err.txt)"
  fi
  ahead=${cmp%%$'\t'*}
  status=${cmp#*$'\t'}
  if [ "$ahead" != "0" ] || { [ "$status" != "behind" ] && [ "$status" != "identical" ]; }; then
    say "UNMERGED: ${name} (${status}, ${ahead} commit(s) not in the live branch)"
    unmerged_n=$((unmerged_n + 1))
    continue
  fi
  if ! dates=$(gh_out gh api "repos/${OWNER}/${REPO}/commits/${sha}" --jq '[.commit.author.date, .commit.committer.date] | @tsv'); then
    fail "$name" "could not read commit date: $(cat /tmp/gh-err.txt)"
  fi
  author=${dates%%$'\t'*}
  committer=${dates#*$'\t'}
  from_today=0
  case "$name" in
    *20261014*|*20261015*) from_today=1 ;;
  esac
  if printf '%s\n' "$created_today" | grep -Fxq "$name"; then
    from_today=1
  fi
  case "$author" in
    2026-10-14*|2026-10-15*) from_today=1 ;;
  esac
  case "$committer" in
    2026-10-14*|2026-10-15*) from_today=1 ;;
  esac
  if [ "$from_today" = "1" ]; then
    say "TODAY: ${name} (${committer})"
    today_n=$((today_n + 1))
    continue
  fi
  printf '%s\t%s\n' "$name" "$sha" >> /tmp/merged.tsv
  say "MERGED: ${name} ${sha}"
  merged_n=$((merged_n + 1))
done < /tmp/branches.tsv

say ""
say "KEPT ON PURPOSE: ${kept}"
say "LEFT BECAUSE THEY ARE FROM TODAY: ${today_n}"
say "LEFT BECAUSE THEY ARE NOT MERGED: ${unmerged_n}"
say "MERGED INTO ${BASE}: ${merged_n}"

if ! grep -qx "KEEP: ${BASE}" "$RESULT"; then
  fail "$BASE" "live branch was not in the keep list"
fi

deleted=0
if [ "$MODE" = "delete" ]; then
  say ""
  say "DELETING MERGED BRANCHES"
  while IFS="$(printf '\t')" read -r name sha; do
    [ -n "$name" ] || continue
    case "$name" in
      "$BASE"|"recover/launch-now-20260915-evening"|"main"|"$SELF")
        fail "$name" "refused to delete a protected branch"
        ;;
    esac
    fresh=$(gh_out gh api "repos/${OWNER}/${REPO}/branches/${name}" --jq .commit.sha || true)
    if [ "$fresh" != "$sha" ]; then
      fail "$name" "branch moved or disappeared before delete, so it was left in place"
    fi
    if ! cmp=$(gh_out gh api "repos/${OWNER}/${REPO}/compare/${live_sha}...${fresh}" --jq '[.ahead_by, .status] | @tsv'); then
      fail "$name" "could not re-check the live branch: $(cat /tmp/gh-err.txt)"
    fi
    ahead=${cmp%%$'\t'*}
    status=${cmp#*$'\t'}
    if [ "$ahead" != "0" ] || { [ "$status" != "behind" ] && [ "$status" != "identical" ]; }; then
      fail "$name" "no longer fully merged (${status})"
    fi
    if ! dates=$(gh_out gh api "repos/${OWNER}/${REPO}/commits/${fresh}" --jq '[.commit.author.date, .commit.committer.date] | @tsv'); then
      fail "$name" "could not read commit date before delete: $(cat /tmp/gh-err.txt)"
    fi
    case "$dates" in
      *2026-10-14*|*2026-10-15*) fail "$name" "tip commit is from today, so it was left in place" ;;
    esac
    if ! err=$(gh_out gh api --method DELETE "repos/${OWNER}/${REPO}/git/refs/heads/${name}"); then
      err=$(cat /tmp/gh-err.txt)
      if ! printf '%s' "$err" | grep -q 'Reference does not exist'; then
        fail "$name" "delete failed: ${err}"
      fi
    fi
    say "DELETED: ${name}"
    deleted=$((deleted + 1))
  done < /tmp/merged.tsv

  if ! gh api "repos/${OWNER}/${REPO}/branches/${BASE}" --jq .name >/dev/null 2>&1; then
    fail "$BASE" "LIVE BRANCH MISSING AFTER DELETES"
  fi
  say "LIVE BRANCH STILL EXISTS: ${BASE}"

  if patch=$(gh api --method PATCH "repos/${OWNER}/${REPO}" --input - << 'JSON'
{"delete_branch_on_merge": true}
JSON
  ); then
    enabled=$(printf '%s' "$patch" | jq -r '.delete_branch_on_merge')
    if [ "$enabled" = "true" ]; then
      say "AUTO-DELETE SETTING: on"
    else
      say "AUTO-DELETE SETTING FAILED: GitHub left it off"
    fi
  else
    say "AUTO-DELETE SETTING FAILED: the cleanup token cannot change repository settings"
  fi
fi

say ""
say "DELETED COUNT: ${deleted}"
publish
