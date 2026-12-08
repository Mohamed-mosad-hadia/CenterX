import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, filterStudents, matchesQuery } from '../src/utils/searchUtils.js';

const students = [
  { id: '1', name: 'أحمد علي', stage: 'الصف الأول الثانوي', group: 'مجموعة أ', studentPhone: '0101', parentPhone: '0111', lastCall: '2026-11-12', lectures: [{ title: 'قانون أوم', comments: [{ text: 'ممتاز في الواجب' }] }] },
  { id: '2', name: 'سارة', stage: 'مرحلة مخصصة', group: 'مجموعة ب', studentPhone: '0122', parentPhone: '0155', lastCall: '', lectures: [] },
];

const filters = { query: '', stage: 'ALL', group: 'ALL', callStatus: 'ALL', sort: 'call_asc' };

test('search covers phones, lecture titles, comments and groups', () => {
  assert.ok(matchesQuery(students[0], '0111'));
  assert.ok(matchesQuery(students[0], 'أوم'));
  assert.ok(matchesQuery(students[0], 'ممتاز'));
  assert.ok(matchesQuery(students[1], 'مجموعة ب'));
});

test('other stage filter includes non-standard stages', () => {
  const result = filterStudents(students, { ...filters, stage: 'أخرى' }, new Date(2026, 10, 13));
  assert.deepEqual(result.map((student) => student.id), ['2']);
});

test('dashboard statistics reproduce urgent and recent rules', () => {
  assert.deepEqual(computeStats(students, new Date(2026, 10, 13)), { totalStudents: 2, recent: 1, urgent: 1, uniqueLessons: 0 });
});

test('dashboard counts a scheduled lesson once per title, day, stage and group', () => {
  const lesson = { title: 'Lesson One', dateStudied: '2026-12-08' };
  const row = { stage: 'First', group: 'A', lectures: [lesson] };
  const input = [
    row,
    { ...row, lectures: [{ ...lesson, title: ' lesson  one ', attendance: false }] },
    { ...row, group: 'B' },
    { ...row, stage: 'Second' },
    { ...row, lectures: [{ ...lesson, dateStudied: '2026-12-09' }, { title: 'Undated lesson' }] },
  ];
  assert.equal(computeStats(input).uniqueLessons, 4);
});
