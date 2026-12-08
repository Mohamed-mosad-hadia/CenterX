# Bug and blocker report

## SEC-01 — Client session is trusted without backend authorization

- **Severity:** High for production use; documented preview limitation in the current repository.
- **Evidence:** `src/services/authService.js` reads a JSON session from sessionStorage and accepts a recognized role; `hasPermission` checks the session's permission array. `src/app/App.jsx` selects the admin or student portal from that role. The project has no backend, and `docs/ARCHITECTURE.md` says these checks are only an interface concern.
- **Steps to reproduce in a disposable browser profile:** Sign in to a preview account, inspect the local session object in sessionStorage, change the role/permissions there, and refresh. This reproduction was **not executed** because browser automation was unavailable.
- **Expected:** A trusted backend verifies identity and authorizes each operation; a client-edited session cannot grant access.
- **Actual from code inspection:** The frontend accepts the locally stored session and renders controls based on its fields. No server-side access check exists in this project.
- **Recommendation:** Implement backend authentication and authorization before deploying with real student data. Remove static demo credentials from the production bundle.
- **Screenshot:** None; browser reproduction blocked.

## ENV-01 — Browser automation and recording unavailable

- **Severity:** Blocker for this testing request; not classified as an application bug.
- **Steps:** Start the built Vite preview; launch isolated Chrome or Edge with remote debugging; request browser UI/capture through the in-app and Windows browser tools.
- **Expected:** A stable browser target that accepts interactions and yields screenshots/frames.
- **Actual:** Local Chrome and Edge exited after GPU process errors, the in-app browser reported `The browser access host is unavailable`, and native Chrome capture could not obtain the window's accessibility state. Therefore no actual UI result, screenshot, console/network log, or MP4 could be verified.
- **Next action:** Rerun `test-plan.md` where browser automation and screen capture work. Record failures and update `test-results.md` with observed results.
