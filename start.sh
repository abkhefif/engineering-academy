#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/dist"
exec python3 -m http.server 8765 --bind 127.0.0.1
