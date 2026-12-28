#!/usr/bin/env bash
set -euo pipefail
export STORE_E2E_ORIGIN=http://127.0.0.1:8080
export STORE_E2E_STAFF=staff@example.invalid
export STORE_E2E_SECRET="$(node -p 'crypto.randomUUID()')"
export QUOTE_E2E_ORIGIN="$STORE_E2E_ORIGIN"
export CHROME_PATH="$(node -p 'require("playwright").chromium.executablePath()')"
test -x "$CHROME_PATH"
CUSTOM_NATION_DATA_DIR="$(mktemp -d)"
CUSTOM_NATION_DATA_DIR="$CUSTOM_NATION_DATA_DIR" VITE_AUTH_ENABLED=true AUTH_SECRET="$STORE_E2E_SECRET" CUSTOM_NATION_ADMIN_EMAILS="$STORE_E2E_STAFF" \
  CUSTOM_NATION_PUBLIC_ORIGIN="$STORE_E2E_ORIGIN" VITE_CN_SHOW_SITE=1 \
  setsid npm run dev > "$CUSTOM_NATION_DATA_DIR/server.log" 2>&1 &
site=$!
trap 'kill -- "-$site" 2>/dev/null || true' EXIT
for attempt in {1..60}; do
  kill -0 "$site" || { tail -30 "$CUSTOM_NATION_DATA_DIR/server.log"; exit 1; }
  if curl --max-time 15 -fsS "$STORE_E2E_ORIGIN/" >/dev/null 2>&1; then
    # Verify the real npm entry point in the isolated Linux network namespace.
    awk '$2 ~ /:1F90$/ && $4 == "0A" { if ($2 != "0100007F:1F90") bad=1; seen=1 } END { exit (!seen || bad) }' /proc/net/tcp /proc/net/tcp6
    echo "PASS npm run dev listening only on IPv4 loopback port 8080"
    node --experimental-strip-types --import ./scripts/node-test-hooks.mjs scripts/article-browser.mjs
    node --experimental-strip-types --import ./scripts/node-test-hooks.mjs scripts/newsletter-local-d1.mjs
    node scripts/newsletter-browser.mjs
    node scripts/account-browser.mjs
    # npm test chains three native commands with &&. Preserve its failure,
    # and run any groups the shell could not reach for a complete inventory.
    if npm test 2>&1 | tee "$CUSTOM_NATION_DATA_DIR/native.log"; then
      node scripts/private-page-browser.mjs
      node scripts/role-browser.mjs
      node scripts/media-input-browser.mjs
      node scripts/privacy-browser.mjs
      node scripts/modal-focus-browser.mjs
      exit 0
    fi
    completed=$(grep -Ec '^(ℹ|#) skipped [0-9]+' "$CUSTOM_NATION_DATA_DIR/native.log" || true)
    node --input-type=module - "$completed" <<'NODE'
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const groups = JSON.parse(readFileSync("package.json", "utf8")).scripts.test.split(" && ");
const count = Number(process.argv[2]);
if (!count || groups.length !== 3) throw Error("Unexpected test inventory");
for (const command of groups.slice(count)) {
  const result = spawnSync(command, { shell: true, stdio: "inherit" });
  if (result.error) throw result.error;
}
NODE
    exit 1
  fi
  sleep 1
done
tail -30 "$CUSTOM_NATION_DATA_DIR/server.log"
exit 1
