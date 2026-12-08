# Architecture

## Technology assessment

The application is a single workflow with modal subflows, not a set of navigable pages, so React Router would add no value. The selected stack is React with JavaScript ES modules, Vite, hooks, semantic HTML, and modular plain CSS. No state library, CSS framework, form library, or icon dependency is required.

The original CDN Tailwind dependency is intentionally replaced with local CSS. This makes the build deterministic and separates style from JSX while retaining the indigo/slate visual identity, RTL behavior, card/table hierarchy, responsive breakpoints, rounded panels, and modal interaction patterns.

## Folder structure

- `src/app`: application shell.
- `src/pages`: workflow composition and modal coordination.
- `src/components/common`: reusable buttons, modal, confirmation, empty/loading states, icons, and toasts.
- `src/components/students`: filters, form, card view, and table view.
- `src/components/lectures`: lecture and comment manager.
- `src/components/groups`: stage/group administration.
- `src/components/dashboard`: KPI presentation.
- `src/components/data`: backup/restore and WhatsApp report dialogs.
- `src/pages/LoginPage.jsx`: responsive login entry screen and client-side interaction states.
- `src/hooks`: student/group domain state and derived filters.
- `src/services`: persistence adapter, immutable student operations, credential hashing/authentication, file export/import, and WhatsApp message generation.
- `src/utils`: dates, phone normalization, validation, filtering, sorting, and statistics.
- `src/constants`: data contract constants and original seed data.
- `src/config/staticFrontendData.js`: frontend-only role matrix, demo identities and student-dashboard fixtures; the explicit seam to replace with Backend adapters.
- `src/styles`: tokens, global rules, layout, and component styles.
- `tests`: Node-based tests for domain logic and data compatibility.

## Data flow

`StudentsPage` loads the local adapter through `useStudents`. Domain changes are expressed as hook actions; each action creates new immutable state and persists that exact state. Presentation components receive data and callbacks only. `useFilters` derives the visible collection without copying domain state.

Persistence is asynchronous but UI updates are immediate. Save failures are surfaced through storage status and toast notifications. localStorage remains the fast primary read path and IndexedDB remains the redundant fallback used by the source app.

## Backend integration

The UI depends on the repository-shaped methods used in `storageService`: load, save students, save groups, and storage health. A future API adapter can implement equivalent operations and be injected into `useStudents`; components do not need to change.

Expected future resources are students, lectures nested under students (or separately related by student ID), lecture comments, stages/groups, and current-user permissions. Operations that will need API calls are list/search, student CRUD, group CRUD, last-contact updates, lecture CRUD, comment CRUD, and server-side backup/export where required.

The frontend has explicit `root`, `assistant`, and `student` roles. `App` routes sessions to the appropriate dashboard, while permission checks control which admin actions are rendered. These checks are an interface concern only; the Backend must authorize every operation and local persistence provides neither multi-user synchronization nor a server-side security boundary.

### Authentication boundary

`authService` owns a normalized session contract. Its current `static-frontend` adapter uses the fixtures in `staticFrontendData.js` only to preview role routing and must be replaced before production. The same service boundary can later normalize Backend authentication without changing `LoginPage`, `StudentsPage`, or `StudentDashboardPage`.

`credentialService` remains isolated as the local-development adapter for the previously requested Add Student credential fields. It is deliberately not used by role login. Production student account provisioning and password hashing belong to the Backend. See `FRONTEND_BACKEND_HANDOFF.md` for the session and student-dashboard shapes.
