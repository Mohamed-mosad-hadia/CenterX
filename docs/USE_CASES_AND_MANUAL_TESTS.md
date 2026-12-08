# Portal Use Cases and Manual Test Report

## Portal map

The application has one login page and two destination portals:

1. **Admin portal** — shared shell for `root` and `assistant`, with actions rendered from session permissions.
2. **Student portal** — restricted to the authenticated student's normalized dashboard data.

The development ports are not separate products or APIs. Port `5177` is the user-visible Vite preview left open for manual review. Port `5178` was an isolated origin used only for the end-to-end QA run so the user's preview data was not modified. Production should serve one frontend origin; the Backend URL belongs in environment configuration later.

## Permission matrix

| Capability | Root teacher | Assistant | Student |
| --- | :---: | :---: | :---: |
| View admin dashboard | ✓ | ✓ | — |
| Manage assistant/team preview | ✓ | — | — |
| Add students | ✓ | ✓ | — |
| Edit students | ✓ | ✓ | — |
| Delete students | ✓ | — | — |
| Update contact date | ✓ | ✓ | — |
| Manage lectures/comments | ✓ | ✓ | — |
| Parent reports | ✓ | ✓ | — |
| Manage groups | ✓ | — | — |
| Export CSV | ✓ | ✓ | — |
| Backup/restore/reset | ✓ | — | — |
| View own student dashboard | — | — | ✓ |

These frontend checks are not production authorization. FastAPI must enforce the same rules for every operation.

## Primary end-to-end use case

### UC-01 — Teacher provisions a student account

1. Root signs in and opens Add Student.
2. Root enters the student profile, unique username, initial password, stage, group, contact data and optional lectures.
3. Frontend validates required fields, username format and case-insensitive uniqueness.
4. The local preview adapter stores the student and credential hash without plaintext.
5. Dashboard totals update immediately.

### UC-02 — Student signs in and sees their data

1. Student enters the credentials created in UC-01.
2. Authentication resolves the matching student ID.
3. `studentDashboardService` reads that exact student from the same repository.
4. Identity, phone, group and lectures appear in the student portal.
5. Attendance/grades/payments remain unavailable until the corresponding Backend data exists; the UI does not substitute another student's fixture values.

### UC-03 — Assistant supports the teacher

1. Assistant signs in to the shared admin portal.
2. Assistant can search, add/edit students, update contacts, manage lectures, send reports and export.
3. Team management, deletion, groups and backup/reset controls are absent.
4. FastAPI will repeat these permission checks server-side.

## Manual test results — 13 November 2026

| Test | Result | Evidence checked |
| --- | --- | --- |
| Root login and full navigation | Pass | Add Student, Team, Groups, Backup, Export and Delete visible |
| Team permission preview | Pass | Root and Assistant roles rendered with distinct permission lists |
| Required Add Student validation | Pass | Name, username and initial-password errors rendered |
| Create student with credentials | Pass | Student total changed 5 → 6; lecture total changed 10 → 11 |
| Case-insensitive username uniqueness | Pass | Duplicate uppercase username rejected |
| Student login with created credentials | Pass | New account authenticated as `student` |
| Cross-portal data consistency | Pass | Student name, group and created lecture matched admin data |
| Missing Backend domains | Pass | Grades/payments shown unavailable/empty, not fabricated |
| Student attendance filter | Pass | Absence filter empty state and All restoration worked |
| Incorrect password | Pass | Generic invalid-credentials message; no account disclosure |
| Assistant action restrictions | Pass | No Team, Groups, Backup or Delete controls |
| Assistant search/edit access | Pass | New student found; edit form opened with optional password change |
| Mobile student portal | Pass | 390×844 viewport; client width equaled scroll width |
| Browser console after repair | Pass | Root, assistant and fresh student sessions had no warnings/errors |
| Automated tests | Pass | 16/16 |
| Production build | Pass | Vite build completed |

## Defect found and fixed during manual QA

The first dynamic student login exposed a React Hooks ordering error: loading returned before the interactive filter hook ran, and the loaded render then added another hook. The automated service test could not detect this UI lifecycle error. Hooks now run unconditionally before loading/error returns, and a fresh browser session verified the repair with a clean console.

## Known frontend limitations before FastAPI integration

- Team management is a read-only role preview; account CRUD belongs to the Backend.
- The current admin model does not capture attendance, grades or payments.
- Student password recovery, Google and Facebook login are explicit unavailable states.
- The WhatsApp teacher number is a demo configuration value.
- Local browser storage is single-device preview persistence, not multi-user synchronization.
- Static preview accounts and passwords must be removed before production.
