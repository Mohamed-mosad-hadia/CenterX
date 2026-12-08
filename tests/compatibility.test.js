import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudentsCsv, parseBackupText } from '../src/services/exportService.js';
import { normalizeStudent } from '../src/services/studentService.js';
import { buildProgressReport } from '../src/services/whatsappService.js';
import { formatPhoneForWhatsApp } from '../src/utils/phoneUtils.js';

test('legacy string lectures are normalized without data loss', () => {
  const student = normalizeStudent({ id: 'old', name: 'طالب', lastCall: '2026-01-02', lectures: ['محاضرة قديمة'] }, new Date(2026, 0, 3));
  assert.equal(student.lectures[0].title, 'محاضرة قديمة');
  assert.equal(student.lectures[0].dateStudied, '2026-01-02');
  assert.deepEqual(student.lectures[0].comments, []);
});

test('restore accepts both v3 envelope and legacy top-level arrays', () => {
  assert.equal(parseBackupText(JSON.stringify([{ id: '1', name: 'أ' }])).students.length, 1);
  const restored = parseBackupText(JSON.stringify({ students: [{ id: '2', name: 'ب' }], stageGroups: { أخرى: ['س'] } }));
  assert.deepEqual(restored.stageGroups, { أخرى: ['س'] });
});

test('CSV has UTF-8 BOM and safely escapes quotes', () => {
  const csv = createStudentsCsv([{ name: 'أحمد "المجتهد"', lectures: [], stage: '', group: '', studentPhone: '', parentPhone: '', lastCall: '', notes: '' }]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.match(csv, /"أحمد ""المجتهد"""/);
});

test('Egyptian mobile numbers and parent reports stay compatible', () => {
  assert.equal(formatPhoneForWhatsApp('010 1234 5678'), '201012345678');
  const report = buildProgressReport({ name: 'أحمد', stage: 'أولى', group: 'أ', parentPhone: '01012345678', lectures: [], lastCall: '', notes: '' });
  assert.match(report, /لم تسجل محاضرات بعد/);
  assert.match(report, /أحمد/);
});
