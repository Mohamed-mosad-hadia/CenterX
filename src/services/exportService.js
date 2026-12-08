import { normalizeStudents } from './studentService.js';
import { assertUniqueUsernames } from './credentialService.js';

export function createBackup(students, stageGroups, now = new Date()) {
  return {
    app: 'EduStudentTracker',
    version: '3.0',
    exportDate: now.toISOString(),
    students,
    stageGroups,
  };
}

export function parseBackupText(text) {
  const parsed = JSON.parse(text);
  const sourceStudents = Array.isArray(parsed) ? parsed : parsed.students;
  if (!Array.isArray(sourceStudents)) throw new Error('صيغة ملف النسخة الاحتياطية غير صحيحة');
  const students = normalizeStudents(sourceStudents);
  assertUniqueUsernames(students);
  return {
    students,
    stageGroups: !Array.isArray(parsed) && parsed.stageGroups && typeof parsed.stageGroups === 'object'
      ? parsed.stageGroups
      : null,
  };
}

function quoteCsv(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function createStudentsCsv(students) {
  const headers = ['اسم الطالب', 'المرحلة التعليمية', 'المجموعة', 'رقم الطالب', 'رقم ولي الأمر', 'آخر تاريخ اتصال', 'المحاضرات وتعليقاتها', 'ملاحظات عامة'];
  const rows = students.map((student) => {
    const lectures = (student.lectures || []).map((lecture) => {
      const comments = (lecture.comments || []).map((comment) => `[تعليق: ${comment.text}]`).join(' ');
      return `${lecture.title} (${comments})`;
    }).join(' | ');
    return [student.name, student.stage, student.group, student.studentPhone, student.parentPhone, student.lastCall, lectures, student.notes]
      .map(quoteCsv).join(',');
  });
  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}

export function downloadText(content, fileName, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadBackup(students, stageGroups) {
  const date = new Date().toISOString().split('T')[0];
  downloadText(JSON.stringify(createBackup(students, stageGroups), null, 2), `students_backup_${date}.json`, 'application/json;charset=utf-8');
}

export function downloadCsv(students) {
  const date = new Date().toISOString().split('T')[0];
  downloadText(createStudentsCsv(students), `students_and_groups_${date}.csv`, 'text/csv;charset=utf-8');
}
