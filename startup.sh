#!/bin/sh
set -eu
PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$PROJECT_DIR"
if curl -fsSI --max-time 2 http://127.0.0.1:8080/ 2>/dev/null | grep -qi 'x-custom-nation: preview-repair'; then
  exit 0
fi
mkdir -p "$PROJECT_DIR/.local-data"
node scripts/setup-data.mjs
nohup npm run dev -- --strictPort > "$PROJECT_DIR/dev.log" 2>&1 &
echo $! > "$PROJECT_DIR/.local-data/preview.pid"
echo "Custom Nation preview started. See dev.log for readiness."
