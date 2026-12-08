# Student Tracking System

Arabic student tracking website using React, FastAPI and SQLite. A parent and student share one account. The first installation contains no students or demo logins.

## Local setup

From the project root, create and activate a Python 3.12 virtual environment. Run the following commands in that environment:

```sh
python -m pip install -r backend/requirements.txt
python -m alembic upgrade head
python -m backend.setup_teacher
npm ci
npm run build
```

For local HTTP, set `TRACKER_LOCAL_HTTP=1` in the shell running the server (PowerShell: `$env:TRACKER_LOCAL_HTTP='1'`). Run `python -m uvicorn backend.main:app` and open http://127.0.0.1:8000. During development `npm run dev` proxies API requests to that server.

## Deployment and testing

See [CenterX deployment](backend/DEPLOY.md) for installation, rollback and backups. Keep the private database outside any public static directory. The deployment archive contains the built frontend and server code.

Run `npm test` for frontend checks. Install `backend/requirements-test.txt` and run `python -m pytest backend/test_api.py` for server permissions and restore checks. With Chrome installed and a fresh frontend build, run `python -m backend.browser_check` to test the three portals against an isolated temporary database.

The reports in docs and testing-documentation describe the historical frontend prototype.
