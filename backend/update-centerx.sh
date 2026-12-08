#!/usr/bin/env bash
set -euo pipefail
umask 077
[ "$(id -un | tr '[:upper:]' '[:lower:]')" = centerx ]
cd "$(dirname "$0")/.."
data="$HOME/centerx-data"
[ "$(pwd -P)" = "$(cat "$data/app-path")" ]
[ "$(git branch --show-current)" = deploy ]
git diff --quiet && git diff --cached --quiet || { echo "Commit or remove local changes first."; exit 1; }
export TRACKER_DB="$data/tracker.sqlite3"
test -s "$TRACKER_DB"
probe=$(cat "$data/probe-path")
py="$probe/venv/bin/python"
mkdir -p "$data/backups"
"$py" - "$TRACKER_DB" "$data/backups/$(date -u +%Y%m%dT%H%M%SZ).sqlite3" <<'PY'
import sqlite3
import sys
from contextlib import closing
with closing(sqlite3.connect(sys.argv[1])) as source, closing(sqlite3.connect(sys.argv[2])) as dest:
    source.backup(dest)
PY
git pull --ff-only origin deploy
"$py" -m pip install -r backend/requirements.txt
"$py" -m alembic upgrade head
"$py" -c 'from backend.main import app; from pathlib import Path; assert Path("dist/index.html").is_file()'
"$probe/venv/bin/pa" website reload --domain centerx.pythonanywhere.com
