# Refactoring report

## Outcome

The application embedded in `shim.html` has been migrated in place to a modular React/Vite application. The original source file remains untouched and its SHA-256 hash before and after the work is `27CB92088CDFE852CA235D4081BF7F01D08A79009F56FF6A7C5870190D87F8EA`.

## Technology decision

React 18, JavaScript ES modules, Vite 5, hooks, semantic HTML, and plain modular CSS were selected. These versions support the installed Node 22.11 runtime. React Router was not added because the product is one dashboard workflow with modal subflows. No state, CSS, form, icon, or persistence library was introduced.

## Extracted and migrated

- Five original seed students, stage/group seed mapping, lectures, dates, and comments.
- Dashboard totals and the exact recent/medium/late/never thresholds.
- Card and table views.
- Student add, edit, delete, phone fields, parent phone, stage, group, last contact, notes, and quick lecture titles.
- Stage-aware group options, create/delete behavior, and custom group creation from the student form.
- Group rename was added to satisfy the requested CRUD scope; assigned students are updated atomically when a group is renamed.
- Lecture add/delete and separate comment add/delete flows.
- Search across student names, both phone fields, groups, lecture titles, and comment text.
- Stage, group, contact-status filters and all four original sort modes.
- Direct call links, direct WhatsApp links, and editable parent progress reports.
- Automatic/manual local persistence, IndexedDB redundancy, storage-health warning, JSON backup/restore, reset, and CSV export.
- Original v1/v2 localStorage keys, IndexedDB name/store, legacy top-level array backups, and string-lecture normalization.

## Architectural improvements

- Global mutable variables and DOM IDs no longer act as application state.
- HTML string generation and listener reattachment were replaced by declarative components.
- Data operations, backup/export, phone formatting, WhatsApp reports, validation, status calculation, filtering, and UI presentation have separate modules.
- Immutable domain updates prevent stale modal object references.
- Persistence implements a repository-shaped local adapter suitable for later replacement with an API adapter.
- Styling is local, tokenized, responsive, and independent of the Tailwind CDN.
- Dialogs support Escape/backdrop close, semantic dialog roles, and accessible action labels.

## Validation performed

### Automated tests

`npm test`: 15/15 passing.

- Contact status at 3-day and 7-day boundaries, including no-contact and future-date compatibility.
- Search in phones, groups, lecture titles, and comments.
- Non-standard “other” stage behavior.
- Dashboard recent/urgent/lecture counts.
- Legacy string-lecture normalization.
- v3 and legacy-array JSON restore.
- UTF-8 BOM and quote escaping in CSV.
- Egyptian WhatsApp phone formatting and report content.
- Login required/format validation, PBKDF2 password verification, unique usernames, student sessions, session creation/clear, and confirmation that plaintext passwords are never persisted.

### Build

`npm run build`: successful with 73 transformed modules. Production output was generated in `dist/`.

### Browser interactions

Validated against the Vite development build:

- Initial five-student seed and dashboard totals.
- Add a student, then edit the same student.
- Add a lecture with an initial comment and add a second separate comment.
- Search by lecture content and find the expected student.
- Generate the parent report and verify that it contains the edited student and new lecture.
- Switch to table view.
- Reload and verify persistence.
- Inspect browser console: no warnings or errors.
- Test at 390×844: document width matched the client width (no horizontal overflow), one-column cards rendered, and the modal stayed within the viewport (374 px wide with 8 px margins).

Delete buttons and destructive reset confirmations were rendered and code-reviewed but were not committed during browser automation, so the test environment’s data was not destructively altered. Domain mutations use the same already-tested persistence path.

## Files created

- Root Vite/package configuration and README.
- `src/app`, `src/pages`, `src/components`, `src/hooks`, `src/services`, `src/utils`, `src/constants`, and modular `src/styles`.
- Node test files under `tests/`.
- Requested documentation under `docs/`.

See `ARCHITECTURE.md` for responsibilities and future API contracts and `FUNCTIONALITY_INVENTORY.md` for the original-to-new mapping.

## Known limitations

- Persistence remains browser-local and is not multi-user synchronization.
- Authentication, roles, permissions, and Backend endpoints are intentionally not implemented.
- Comment editing is not included because the source application supported add/delete only; no existing behavior was removed.
- Direct WhatsApp launching depends on a valid phone number and the user’s available WhatsApp client/session.
- The Cairo web font is loaded from Google Fonts when online; the CSS includes local system fallbacks for offline use.

## Login page addition

A responsive login gate was added from the supplied two-panel design reference. It includes the supplied student illustration, LTR form composition, username and password validation, accessible error messages, password visibility control, Caps Lock feedback, disabled/loading submission state, session-only continuity, and a logout action in the dashboard header. Student credentials are verified locally against salted PBKDF2 hashes; plaintext passwords are never persisted. Social sign-in, registration, recovery, server-side authentication, and OAuth remain explicit integration points until the project owner provides the Backend configuration.

## Student credentials addition

The add/edit student form now includes a unique username and an initial password. New students require both values. Existing credentialed students may change their username and can leave the password empty to preserve the existing hash. Legacy students remain editable without being forced to create an account; entering either credential field starts account validation. Usernames are normalized to lowercase and enforced as unique both in the form and immediately before persistence. JSON restore also rejects duplicate usernames, while legacy backups without credentials remain compatible. CSV export intentionally excludes credential material.

Passwords are derived with the browser Web Crypto API using PBKDF2-HMAC-SHA-256, 310,000 iterations, a random 16-byte salt, and a 32-byte output. The stored credential object contains only the normalized username, hash, salt, iteration count, and algorithm identifier. This protects against plaintext disclosure in local storage and backups, but it does not turn browser-local persistence into a secure multi-user database; production authentication and authorization must be enforced by the future Backend.

## Role and student-dashboard frontend pass

The supplied Django `Student_Dashboard.html` was treated as a data and feature reference. Its identity block, grade average, attendance rate, payment summary, attendance/grade history, payment history and registration date were migrated to a responsive React `StudentDashboardPage`. The malformed extra closing `div`, fixed-height image header, external Font Awesome dependency and Django template coupling were not copied.

The frontend now previews three session roles. Root and assistant sessions reach the admin dashboard with different rendered actions; students reach the new student dashboard. A root-only team modal documents the frontend permission matrix. All preview identities, permissions and student-dashboard data live in `src/config/staticFrontendData.js`, and the Backend handoff contract is documented separately. No API endpoints or Backend authentication behavior were invented.

The student dashboard was subsequently enhanced with an animated progress ring, next-session card, teacher announcement, four performance cards, interactive attendance filtering, grade progress bars, configurable WhatsApp contact actions, richer responsive header/footer treatment, and reduced-motion support. The footer credits Software Engineer محمد مساعد as requested.

An end-to-end local integration adapter now allows a student provisioned by the admin form to authenticate and load their own identity, group and lecture data through `studentDashboardService`. Service integration tests and a complete isolated-origin manual workflow validate root, assistant and student behavior. Manual QA found and fixed a React Hooks ordering regression that service-level tests could not expose. See `USE_CASES_AND_MANUAL_TESTS.md` for the exact role matrix, results and remaining Backend-owned capabilities.

Browser QA verified the desktop two-panel composition, required and malformed-input errors, password visibility toggle, provider-unavailable feedback, entry to the dashboard, session continuity after reload, and a clean browser console. Responsive checks passed at 768×1024 and 390×844 with no horizontal overflow; the mobile card measured 366 px inside a 390 px viewport and correctly stacked the illustration above the form.
