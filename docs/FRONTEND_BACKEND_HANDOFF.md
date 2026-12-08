# Frontend / Backend Handoff

## Current frontend boundaries

The React application now has three frontend roles:

| Role | Destination | Frontend capabilities |
| --- | --- | --- |
| `root` | Admin dashboard | Full dashboard, team preview, students, groups, lectures, delete, backup and export |
| `assistant` | Admin dashboard | Student create/update, contact follow-up, lectures, reports and export; no team, delete, groups or backup |
| `student` | Student dashboard | Own summary, attendance/grades and payments only |

Role-based rendering improves the user experience, but it is not authorization. The Backend must verify every protected operation independently.

## Static development adapter

`src/config/staticFrontendData.js` is the single static source used while the Backend is unavailable. It contains:

- Role and permission names.
- The role-to-permissions matrix.
- Clearly marked demo accounts for frontend routing tests.
- Static team members for the root team-management preview.
- Student-dashboard preview data.
- The minimum frontend data-contract field names.

The demo passwords are public frontend fixtures and must never become production accounts. Replace `authenticateUser` in `authService` with the real authentication adapter and remove `STATIC_AUTH_USERS` before deployment.

## Session contract

The frontend expects a successful authentication adapter to return:

```text
{
  userId,
  displayName,
  role: "root" | "assistant" | "student",
  permissions: string[]
}
```

The frontend does not require a specific endpoint, token format or transport. The Backend owner can implement those decisions without changing page components as long as this normalized session shape is returned.

## Student dashboard contract

The supplied Django template was mapped to this normalized frontend shape:

```text
{
  student: {
    id,
    name,
    phone,
    group: { id, name } | null,
    registrationDate
  },
  summary: {
    averageGrade,
    attendanceRate,
    paidCount,
    totalPayments
  },
  progress: {
    completedLessons,
    totalLessons,
    streakDays
  },
  nextSession: {
    title,
    date,
    time,
    location
  },
  announcement: { title, text },
  teacher: { name, whatsappNumber },
  records: [{
    id,
    date,
    attendance,
    grade,
    notes
  }],
  payments: [{
    id,
    month,
    isPaid
  }]
}
```

Dates should be sent in ISO date form (`YYYY-MM-DD`). Numeric summaries remain numbers so the frontend can format them for Arabic display.

`teacher.whatsappNumber` in the static fixture is a demo value. Replace it from Backend/configuration data before enabling the production WhatsApp action.

## Student account provisioning

The Add Student form currently retains the requested username and initial-password UI and its local-development credential adapter. This is not the source used by the new role preview login. When the Backend is connected, account provisioning should be a Backend operation: the frontend sends the initial password once over HTTPS, the server validates uniqueness and hashes it, and responses never return the password or password hash.

## Operations requiring Backend authorization

- Authenticate, refresh and terminate sessions.
- Create, update, suspend and delete assistant accounts.
- Assign and change roles or permissions.
- Student CRUD and account provisioning.
- Group, lecture, comment and contact-log mutations.
- Attendance, grade and payment data.
- Backup, restore, export and reset operations.
- Student-dashboard queries restricted to the authenticated student.

No endpoint names were invented in this frontend refactor.

The verified portal workflows and role matrix are documented in `USE_CASES_AND_MANUAL_TESTS.md`.
