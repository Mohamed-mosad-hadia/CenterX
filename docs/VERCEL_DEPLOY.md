# CenterX on Vercel Services

Import the repository root as a Services project. The Vite service serves the page and static assets. The FastAPI service receives requests to `/api` and `/api/*` with the original path. Browser calls and session cookies use the same origin. There are no server-to-server calls or service bindings.

## Database and release

1. Provision PostgreSQL with a pooled connection URL. Set `DATABASE_URL` in Vercel. Use a separate database or branch for Preview deployments. Keep connection URLs out of Git.
2. For the fresh Neon trial database, install `backend/requirements.txt` and run `python -m backend.setup_neon` from the repository root. Enter the **direct** Neon URL in the hidden prompt and choose credentials for the first teacher. This runs Alembic migrations before creating the teacher. It imports no data from PythonAnywhere.
3. For an existing PostgreSQL database, run `python -m alembic upgrade head` with its direct `DATABASE_URL` before routing traffic to the deployment. The runtime can use Neon's pooled URL.
4. After deployment, check `/api/health`, sign in, and verify staff and student data against the intended database before changing any live links.

## Local checks

Run `vercel dev` from the repository root after installing and authenticating the Vercel CLI. The Vite service disables its standalone localhost proxy in Vercel mode, letting Services route API requests. For standalone development, the existing Vite and Uvicorn commands continue to use local SQLite when no `DATABASE_URL` is set.
