# Test results

Date: 8 December 2026. Source code was not changed. Discovery was read-only; only this documentation folder was created.

## Coverage summary

| Area | Result | Evidence |
| --- | --- | --- |
| Architecture, roles, pages and workflows | Inspected | `README.md`, `src/app/App.jsx`, role configuration, pages, services, and `docs/` |
| Existing automated service tests | Passed: 19/19 | `npm test` exit code 0; covers validation, credentials, role permissions, search, data compatibility, and local student/dashboard integration |
| Real browser end-to-end tests | Blocked | Chrome and Edge remote debugging processes exited after GPU process failures; in-app browser reported `The browser access host is unavailable`; native Chrome capture could not obtain accessibility state |
| Console and network checks | Blocked | No stable automated browser session was available; no browser error count is claimed |
| User journey recording | Blocked | No browser screen capture session; `user-journey.mp4` was not generated |
| Admin journey recording | Blocked | No browser screen capture session; `admin-journey.mp4` was not generated |

## Passed checks

- Existing test suite completed with 19 passing, zero failing tests. This is service and utility coverage, not a substitute for browser testing.
- The built preview server started at `http://127.0.0.1:5178/`. Its browser UI could not be reliably opened or captured, so startup alone is not a UI pass.

## Blocked browser scenarios

All scenarios in `test-plan.md` remain untested in a real browser, including login outcomes, role redirection, session persistence, student navigation and filters, admin create/view/update/delete, team and group tools, exports, responsive layouts, UI messages, console errors, and network failures. No feature has been marked passed based on source inspection or the presence of a control.

## Issues found during inspection

- **SEC-01:** This is a frontend-only preview. The local session and its permission list are read from sessionStorage without server validation. Client-side restrictions cannot protect real data. See `bug-report.md`.
- **ENV-01:** Browser automation and recording could not run in this environment. This is an execution blocker, not a demonstrated application defect. See `bug-report.md`.

## Screenshots and video

`screenshots/` is empty because no browser state was captured successfully. No MP4 files were created; empty or synthetic videos would misrepresent the requested journeys.

## Rerun requirements

Run the plan on a machine with a functioning Chrome/Edge automation host and screen recorder, using a fresh browser profile. Record both portals, save failure screenshots, console and network logs, and verify every actual result before updating this report. Keep production and existing local browser data out of scope.
