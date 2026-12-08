#!/usr/bin/env bash
# First deployment from the CenterX PythonAnywhere Bash console.
set -eu
[ "$(id -un | tr '[:upper:]' '[:lower:]')" = centerx ] || { echo "Open the CenterX Bash console."; exit 1; }
appdir=$(cd "$(dirname "$0")/.." && pwd)
domain=centerx.pythonanywhere.com
probe=
for candidate in "$HOME"/fastapi-check-*; do
  [ -x "$candidate/venv/bin/pa" ] || continue
  info=$("$candidate/venv/bin/pa" website get --domain "$domain")
  if [[ "$info" == *"$candidate/venv/bin/uvicorn"* ]]; then
    probe=$candidate
    break
  fi
done
[ -n "$probe" ] || { echo "Could not match the active CenterX test app."; exit 1; }
test ! -e "$probe/main.health-check.py" || { echo "The site was already switched. Review the deployment before updating it."; exit 1; }
cd "$appdir"
umask 077
mkdir -p "$HOME/centerx-data"
export TRACKER_DB="$HOME/centerx-data/tracker.sqlite3"
if [ -e "$appdir/backend/tracker.sqlite3" ]; then
  echo "An existing project database is present. Back it up and migrate it before switching paths."
  exit 1
fi
py="$probe/venv/bin/python"
"$py" -m pip install -r backend/requirements.txt
"$py" -m alembic upgrade head
if ! "$py" -c 'from backend.db import engine,users; from sqlalchemy import select; import sys; c=engine.connect(); sys.exit(0 if c.scalar(select(users.c.id).where(users.c.role=="root")) else 1)'; then
  "$py" -m backend.setup_teacher
fi
"$py" -c 'from backend.main import app; from pathlib import Path; assert Path("dist/index.html").is_file()'
cp "$probe/main.py" "$probe/main.health-check.py"
"$py" - "$probe/main.py.new" "$appdir" "$TRACKER_DB" <<'PY'
import sys
from pathlib import Path
Path(sys.argv[1]).write_text("import os, sys\nos.environ['TRACKER_DB'] = " + repr(sys.argv[3]) +
                            "\nsys.path.insert(0, " + repr(sys.argv[2]) + ")\nfrom backend.main import app\n")
PY
mv "$probe/main.py.new" "$probe/main.py"
printf '%s\n' "$probe" > "$HOME/centerx-data/probe-path"
printf '%s\n' "$appdir" > "$HOME/centerx-data/app-path"
"$probe/venv/bin/pa" website reload --domain "$domain"
echo "Open https://centerx.pythonanywhere.com/ and sign in with the teacher username."

