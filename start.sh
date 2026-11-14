#!/usr/bin/env bash
# KeyFlow one-click launcher for Linux and macOS (source checkout). Needs Node.js 20+.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ is required: https://nodejs.org"; exit 1; }
[ -d node_modules ] || { echo "Installing dependencies..."; npm install || exit 1; }
[ -f dist/index.html ] || { echo "Building KeyFlow..."; npm run build || exit 1; }
exec node launcher/server.cjs "$@"
