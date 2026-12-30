#!/usr/bin/env bash
set -euo pipefail

# Dingle Craft (Build X) — Backup Multiplayer Relay Server Launcher (macOS / Linux)
PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 22+ is required. Install it from https://nodejs.org"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "Warning: Node.js $NODE_MAJOR detected. Node.js 22+ is recommended for running server.ts directly."
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi

if [ ! -f DingleCraft-Compiled.html ] || [ ! -d dist ]; then
  echo "Building game bundle..."
  npm run build
fi

export NODE_ENV="${NODE_ENV:-production}"
echo ""
echo "Starting Dingle Craft Backup Server on http://${HOST}:${PORT}"
echo "Health check: http://localhost:${PORT}/api/ping"
echo "Paste your public HTTPS URL into Multiplayer -> Server URL to fail over players."
echo ""

if [ "$NODE_MAJOR" -ge 22 ]; then
  exec node server.ts --port "$PORT" --host "$HOST"
else
  exec npx tsx server.ts --port "$PORT" --host "$HOST"
fi
