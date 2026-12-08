# Website test plan

Date: 8 December 2026. Target: the local Vite preview of this repository, using a fresh browser profile and origin. Never use an existing browser profile or overwrite stored student data. Use only the documented frontend demo accounts; do not print their passwords or include them in recordings.

## Application overview

- React 18 single page frontend built with Vite 5. There is no backend or HTTP API. Student and group data live in browser localStorage with an IndexedDB fallback; sessions live in sessionStorage.
- One URL (`/`) renders a login page, student portal, or shared root/assistant admin portal according to the local session. Student navigation uses `#overview`, `#performance`, and `#payments` anchors. Admin workflows open dialogs within the same page. No URL based protected routes or pagination are implemented.
- Roles: root teacher (all admin actions), assistant (student create/update, contact, lectures, reports, CSV), and student (own dashboard). Root can manage groups, team, backup, and deletion. These permissions are frontend checks; the repository documentation explicitly requires a future backend to enforce them.
- Preview credentials exist in `src/config/staticFrontendData.js`; locally provisioned student and assistant credentials can also be used. Do not use these accounts in production.

## Pages and features

| Surface | Features to exercise |
| --- | --- |
| Login | Required and malformed fields, invalid and valid credentials, password visibility, unavailable recovery/social options, role destination, logout, refresh/session persistence |
| Student portal | Identity and group, progress and summary, next session and announcement, overview/performance/payments anchors, attendance filters, payment status, teacher contact link, logout |
| Admin dashboard | Statistics, search by name/phone/group/lecture/comment, stage/group/contact filters, sorting, card/table views, empty results and reset |
| Student management | Create with validation, view, edit, contact date, lecture and comment create/delete, delete confirmation, notifications and persistence after refresh |
| Admin tools | Group management, team/permissions, parent report preview, CSV export, JSON backup/download/import, manual save; reset only in a disposable profile |
| Assistant restrictions | Allowed student tasks; absence of team, groups, backup and delete by default; permission change reflected after new login |

## Browser scenarios and expected evidence

1. Open `/` in a new profile. Verify login is shown and no personal data from an existing profile appears. Submit empty fields and malformed input; verify field errors. Submit an incorrect password; verify a generic error. Capture any failure and console/network errors.
2. Sign in as student. Verify identity, dashboard metrics, records and payments. Use every anchor and attendance filter, including an empty state. Check the contact link target without sending a message. Refresh and verify session persistence; log out and verify the login view returns.
3. Sign in as root. Verify statistics against displayed fixture records. Exercise search, filters, sorting and both views. Open each admin dialog. Validate required student fields, create a uniquely named disposable test student, verify it appears, edit it, add lecture/comment, and verify the student portal reflects its own data. Test deletion only on this disposable record. Verify CSV/JSON downloads by opening downloaded files locally. Avoid importing or resetting pre-existing data.
4. Sign in as assistant. Verify permitted actions work and restricted controls are absent. Verify root/student destinations are not available through a changed URL or a new session. Log out.
5. Repeat key pages at 1440×900 and a 390×844 viewport. Check readable text, overflow, keyboard focus, console errors, and network failures.

For each step, record the action, expected result, actual result, and a screenshot when the result differs. A visible button alone is insufficient evidence. Videos should be continuous captures of the actual browser viewport at readable resolution, show pointer movement, avoid passwords and personal data, and end with logout.

## Safe execution boundaries

This is a local preview with seeded demo records. Test mutations belong in a fresh browser profile only. Do not send WhatsApp messages, call phone numbers, import unknown backups, reset existing data, or delete seeded students. A browser test requires a working browser automation and screen capture host; if unavailable, mark the scenarios blocked rather than passed.
