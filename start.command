#!/usr/bin/env bash
# macOS double-click launcher (Finder runs .command files in Terminal). Run `chmod +x start.command start.sh` once.
exec "$(dirname "$0")/start.sh" "$@"
