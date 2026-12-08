# Deploy CenterX on PythonAnywhere

Push source changes to main. GitHub Actions runs the frontend and API tests, builds React, and publishes the server and built interface to deploy. SOURCE_COMMIT records the tested revision.

## First installation on the CenterX account

In the CenterX Bash console:

```bash
cd "$HOME"
git clone --branch deploy --single-branch https://github.com/Mohamed-mosad-hadia/CenterX.git centerx-tracker && cd centerx-tracker && bash backend/install-centerx.sh
```

For a private repository, enter your GitHub username and a repository-scoped read-only token at the Git password prompt. Keep the token out of shell commands. The installer finds the existing CenterX health check, prompts for your teacher credentials, and switches its launcher after migrations succeed. If a previous installation already holds student data, back it up before switching deployments.

## Updates

```bash
cd "$HOME/centerx-tracker" && bash backend/update-centerx.sh
```

The script checks the active installation, backs up SQLite to ~/centerx-data/backups, pulls the deploy branch, applies dependencies and migrations, and reloads the same website. The live database is ~/centerx-data/tracker.sqlite3. Keep recent copies outside the hosting account and manage old local backups to stay within your storage quota. A Git rollback alone does not undo a database migration.

After the first install or an update, verify /api/health, sign in as teacher and check the student list. If the first launch fails, restore main.health-check.py to main.py in the probe directory recorded in ~/centerx-data/probe-path and reload the CenterX domain. This restores the health page while you diagnose startup.

The teacher can export or restore student JSON through the interface. Restoring replaces student accounts and groups. Keep JSON exports private because they contain student password verifiers. Older backups require the teacher to reset the imported student passwords. Set TRACKER_TEACHER_PHONE in the server environment for WhatsApp contact. Production uses HTTPS.
