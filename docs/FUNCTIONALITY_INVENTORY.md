# Functionality inventory

## Source assessment

The source of truth is `_Gemini - direct access to Google AI_files/shim.html` (SHA-256 `27CB92088CDFE852CA235D4081BF7F01D08A79009F56FF6A7C5870190D87F8EA`). It is a saved, self-contained Arabic RTL page. The application starts at approximately line 720; earlier scripts are injected Gemini sandbox helpers and are not application dependencies.

The original app uses generated Tailwind utility CSS, a small custom scrollbar rule, direct DOM queries, global mutable state, HTML-string rendering, and inline/dynamically assigned event handlers. The refactor replaces those hidden DOM dependencies with React state and explicit props while retaining the data contract and user flows.

## Feature mapping

| Existing behavior | Original implementation | React destination |
| --- | --- | --- |
| Dashboard totals | `updateStats` | `DashboardStats`, `searchUtils.computeStats` |
| Card/table views | `renderCards`, `renderTable` | `StudentCard`, `StudentTable` |
| Add/edit/delete student, username and initial password | form listeners and global `students`; credentials added in React migration | `StudentForm`, `useStudents`, `credentialService` |
| Phone and WhatsApp shortcuts | generated `tel:` / `wa.me` links | student components, `phoneUtils` |
| Last-contact status and “today” update | `getDaysSinceCall`, `getCallStatusInfo`, `logCallToday` | `dateUtils`, `useStudents` |
| Search by names, phones, group, lectures and comments | `getFilteredStudents` | `useFilters`, `searchUtils.filterStudents` |
| Stage/group/contact filters and sorting | DOM select values | `StudentFilters`, `useFilters` |
| Add/delete lectures | lecture modal handlers | `LectureManager`, `useStudents` |
| Add/delete separate lecture comments | dynamic DOM listeners | `LectureManager`, `useStudents` |
| Manage stage groups | `stageGroups` global and group modal | `GroupManager`, `useStudents` |
| Parent progress report with editable text | `openWhatsappReport` | `WhatsAppReport`, `whatsappService` |
| JSON backup/restore | data URI + `FileReader` | `BackupManager`, `exportService` |
| CSV export with UTF-8 BOM | Blob download | `exportService` |
| Manual and automatic persistence | localStorage + IndexedDB | `storageService`, `useStudents` |
| v1/v2 backup/data compatibility | legacy keys and string lecture normalization | `studentService.normalizeStudent`, `storageService` |
| Confirmation and notifications | global callback and injected HTML | `ConfirmDialog`, `ToastContainer` |
| Root/assistant/student role routing | new frontend requirement | `App`, `authService`, `staticFrontendData` |
| Root versus assistant action visibility | new frontend requirement | `StudentsPage`, `AppHeader`, `StudentActions`, `TeamManager` |
| Student summary, attendance, grades and payments | Django `Student_Dashboard.html` reference | `StudentDashboardPage`, `staticFrontendData` |

## State and data models

`Student`: `{ id, name, stage, group, studentPhone, parentPhone, lastCall, lectures, notes, credentials }`.

`credentials`: `{ username, passwordHash, passwordSalt, passwordIterations, passwordAlgorithm }`. The plaintext password exists only in transient form state and is never included in persisted students, JSON backups, CSV exports, or sessions.

`Lecture`: `{ id, title, dateStudied, comments }`.

`Comment`: `{ id, date, text }`.

`stageGroups`: an object keyed by Arabic stage name, with an array of group-name strings per stage.

UI-only state includes active modals, selected student, view mode, filters, confirmation callback, editable WhatsApp message, toast messages, load state, and storage health.

## Persistence and compatibility

- Current keys: `edu_tracker_initialized_v3`, `edu_students_data_v3`, `edu_stage_groups_data_v3`.
- Mirrored legacy keys: `edu_students_tracker_v2`, `edu_stage_groups_v2`.
- Read fallback: `edu_students_tracker_v1`.
- IndexedDB: `StudentTrackerDB_v3`, version 1, object store `appStore`, records `{ key, value, time }`.
- JSON restore accepts both the v3 envelope (`students`, optional `stageGroups`) and a legacy top-level student array.
- Legacy lectures represented by strings are normalized to lecture objects without dropping student data.
- Legacy students without credentials continue to load unchanged. New student accounts require a unique, case-insensitive username and an initial password; restored backups are rejected if they contain duplicate usernames.

## Hidden dependencies removed

- DOM IDs formerly doubled as state access points.
- Rendered HTML required a separate listener-attachment pass.
- Lecture actions depended on a mutable object reference (`activeStudentForLectures`).
- Save functions also triggered unrelated rendering and statistics work.
- Group selects were regenerated through `innerHTML` and escaped manually.
- Modal visibility depended on Tailwind’s `hidden` class mutations.

These are now declarative React relationships. Components never access localStorage or IndexedDB directly.
