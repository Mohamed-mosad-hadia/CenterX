import { isUsernameTaken, normalizeUsername } from '../services/credentialService.js';

export function normalizePhoneInput(value = '') {
  return value.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/[ ()\t-]/g, '').replace(/^00/, '+');
}

function isValidPhone(value) {
  const phone = normalizePhoneInput(value);
  if (phone.startsWith('+20')) return /^\+201[0125][0-9]{8}$/.test(phone);
  return /^(?:01[0125][0-9]{8}|\+[1-9][0-9]{7,14})$/.test(phone);
}

export function validateStudent(student, { students = [], currentStudentId = '', hasCredentials = false } = {}) {
  const errors = {};
  const username = normalizeUsername(student.username);
  const password = student.password || '';
  const credentialsStarted = Boolean(username || password || hasCredentials || !currentStudentId);

  if (!student.name?.trim()) errors.name = 'اسم الطالب مطلوب';
  if (!student.stage) errors.stage = 'المرحلة التعليمية مطلوبة';
  if (!student.group?.trim()) errors.group = 'المجموعة مطلوبة';
  if (credentialsStarted && !username) {
    errors.username = 'اسم المستخدم مطلوب';
  } else if (username && (username.length < 3 || username.length > 32)) {
    errors.username = 'اسم المستخدم يجب أن يكون من 3 إلى 32 حرفاً';
  } else if (username && !/^[\p{L}\p{N}._-]+$/u.test(username)) {
    errors.username = 'استخدم حروفاً أو أرقاماً أو النقطة أو الشرطة فقط';
  } else if (username && isUsernameTaken(students, username, currentStudentId)) {
    errors.username = 'اسم المستخدم مستخدم بالفعل لطالب آخر';
  }

  if (credentialsStarted && !password && !hasCredentials) {
    errors.password = 'كلمة المرور الأولية مطلوبة';
  } else if (password && (password.length < 8 || password.length > 128)) {
    errors.password = 'كلمة المرور يجب أن تكون من 8 إلى 128 حرفاً';
  } else if (password && (!/[\p{L}]/u.test(password) || !/\d/u.test(password))) {
    errors.password = 'كلمة المرور يجب أن تحتوي على حرف ورقم على الأقل';
  }
  if (student.studentPhone && !isValidPhone(student.studentPhone)) {
    errors.studentPhone = 'اكتب رقم موبايل الطالب كاملًا (11 رقمًا للرقم المصري).';
  }
  if (student.parentPhone && !isValidPhone(student.parentPhone)) {
    errors.parentPhone = 'اكتب رقم موبايل ولي الأمر كاملًا (11 رقمًا للرقم المصري).';
  }
  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
