import { getLocalDateIso } from '../utils/dateUtils.js';

export function createId(prefix) {
  const random = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${random}`;
}

export function normalizeStudent(source, now = new Date()) {
  const student = { ...source };
  delete student.password;
  delete student.username;
  student.id ||= createId('std');
  student.name ||= '';
  student.stage ||= 'أخرى';
  student.group ||= 'مجموعة عامة';
  student.studentPhone ||= '';
  student.parentPhone ||= '';
  student.lastCall ||= '';
  student.notes ||= '';
  student.credentials = normalizeCredentials(source.credentials);
  student.lectures = Array.isArray(student.lectures)
    ? student.lectures.map((lecture, index) => normalizeLecture(lecture, student, index, now))
    : [];
  return student;
}

function normalizeCredentials(credentials) {
  if (!credentials || typeof credentials !== 'object') return null;
  const normalized = {
    username: String(credentials.username || '').trim().toLocaleLowerCase('en-US'),
    passwordHash: String(credentials.passwordHash || ''),
    passwordSalt: String(credentials.passwordSalt || ''),
    passwordIterations: Number(credentials.passwordIterations) || 0,
    passwordAlgorithm: String(credentials.passwordAlgorithm || ''),
  };
  return normalized.username && normalized.passwordHash && normalized.passwordSalt ? normalized : null;
}

function normalizeLecture(source, student, index, now) {
  if (typeof source === 'string') {
    return {
      id: createId(`lec-${index + 1}`),
      title: source,
      dateStudied: student.lastCall || getLocalDateIso(now),
      comments: [],
    };
  }
  return {
    ...source,
    id: source.id || createId('lec'),
    title: source.title || '',
    dateStudied: source.dateStudied || '',
    comments: Array.isArray(source.comments)
      ? source.comments.map((comment) => ({ ...comment, id: comment.id || createId('c'), date: comment.date || '', text: comment.text || '' }))
      : [],
  };
}

export function normalizeStudents(students) {
  return Array.isArray(students) ? students.map((student) => normalizeStudent(student)) : [];
}

export function parseLectureTitles(raw = '') {
  return raw.split(/[،,\n]+/).map((title) => title.trim()).filter(Boolean);
}

export function buildStudentFromForm(form, existing, credentials = existing?.credentials || null) {
  const { username: _username, password: _password, lectureTitles: _lectureTitles, ...studentFields } = form;
  const titles = parseLectureTitles(form.lectureTitles);
  const currentLectures = existing?.lectures || [];
  const lectures = titles.length
    ? titles.map((title) => currentLectures.find((lecture) => lecture.title === title) || {
      id: createId('lec'),
      title,
      dateStudied: form.lastCall || getLocalDateIso(),
      comments: [],
    })
    : currentLectures;

  return normalizeStudent({
    ...existing,
    ...studentFields,
    id: existing?.id || createId('std'),
    lectures,
    credentials,
  });
}

export function updateStudent(students, studentId, updater) {
  return students.map((student) => student.id === studentId ? updater(student) : student);
}
