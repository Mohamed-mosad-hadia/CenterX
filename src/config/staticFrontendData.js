export const ROLES = Object.freeze({ ROOT: 'root', ASSISTANT: 'assistant', STUDENT: 'student' });

export const PERMISSIONS = Object.freeze({
  VIEW_ADMIN_DASHBOARD: 'admin.dashboard.view', MANAGE_TEAM: 'team.manage',
  CREATE_STUDENT: 'students.create', UPDATE_STUDENT: 'students.update', DELETE_STUDENT: 'students.delete',
  UPDATE_CONTACT: 'students.contact.update', MANAGE_GROUPS: 'groups.manage', MANAGE_LECTURES: 'lectures.manage',
  MANAGE_PAYMENTS: 'payments.manage',
  SEND_REPORTS: 'reports.send', EXPORT_DATA: 'data.export', MANAGE_BACKUPS: 'data.backup.manage',
  VIEW_STUDENT_DASHBOARD: 'student.dashboard.view',
});

export const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ROOT]: Object.freeze(Object.values(PERMISSIONS).filter((permission) => permission !== PERMISSIONS.VIEW_STUDENT_DASHBOARD)),
  [ROLES.ASSISTANT]: Object.freeze([
    PERMISSIONS.VIEW_ADMIN_DASHBOARD, PERMISSIONS.CREATE_STUDENT, PERMISSIONS.UPDATE_STUDENT,
    PERMISSIONS.UPDATE_CONTACT, PERMISSIONS.MANAGE_LECTURES, PERMISSIONS.SEND_REPORTS, PERMISSIONS.EXPORT_DATA, PERMISSIONS.MANAGE_PAYMENTS,
  ]),
  [ROLES.STUDENT]: Object.freeze([PERMISSIONS.VIEW_STUDENT_DASHBOARD]),
});

// Permissions the root user may selectively grant to a locally-created assistant.
// DELETE_STUDENT is intentionally opt-in and is not part of the default assistant role.
export const ASSISTANT_ASSIGNABLE_PERMISSIONS = Object.freeze([
  ...ROLE_PERMISSIONS[ROLES.ASSISTANT],
  PERMISSIONS.DELETE_STUDENT,
]);
