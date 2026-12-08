import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertUniqueUsernames,
  buildStudentCredentials,
  isUsernameTaken,
  verifyStudentPassword,
} from '../src/services/credentialService.js';
import { buildStudentFromForm, normalizeStudent } from '../src/services/studentService.js';
import { validateStudent } from '../src/utils/validationUtils.js';

test('passwords are salted, hashed, verifiable, and never copied into the student record', async () => {
  const form = { id: '', name: 'طالب', username: 'Student.01', password: 'Secure123', stage: 'أخرى', group: 'عام', lectureTitles: '' };
  const credentials = await buildStudentCredentials(form);
  const student = buildStudentFromForm(form, null, credentials);

  assert.equal(credentials.username, 'student.01');
  assert.equal(credentials.passwordAlgorithm, 'PBKDF2-SHA-256');
  assert.notEqual(credentials.passwordHash, form.password);
  assert.equal(JSON.stringify(student).includes(form.password), false);
  assert.equal(await verifyStudentPassword(credentials, 'Secure123'), true);
  assert.equal(await verifyStudentPassword(credentials, 'Wrong123'), false);
  assert.equal('password' in normalizeStudent({ name: 'Imported', password: 'plaintext' }), false);
});

test('student validation requires unique credentials for new students', () => {
  const students = [{ id: 'one', credentials: { username: 'student.01' } }];
  const form = { name: 'طالب', username: 'STUDENT.01', password: 'Secure123', stage: 'أخرى', group: 'عام' };
  assert.equal(validateStudent(form, { students }).username, 'اسم المستخدم مستخدم بالفعل لطالب آخر');
  assert.equal(isUsernameTaken(students, 'student.01'), true);
  assert.throws(
    () => assertUniqueUsernames([...students, { id: 'two', credentials: { username: 'Student.01' } }]),
    /مكرر/,
  );
});
