const PASSWORD_ALGORITHM = 'PBKDF2-SHA-256';
const PASSWORD_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

export function normalizeUsername(value = '') {
  return value.trim().toLocaleLowerCase('en-US');
}

export function isUsernameTaken(students, username, excludedStudentId = '') {
  const candidate = normalizeUsername(username);
  if (!candidate) return false;
  return students.some((student) => (
    student.id !== excludedStudentId
    && normalizeUsername(student.credentials?.username) === candidate
  ));
}

export async function buildCredentials({ username, password }, existingCredentials = null) {
  const normalizedUsername = normalizeUsername(username);
  const nextPassword = password || '';

  if (!nextPassword && existingCredentials) {
    return { ...existingCredentials, username: normalizedUsername };
  }
  if (!nextPassword) return null;

  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle || !cryptoApi?.getRandomValues) {
    throw new Error('التشفير الآمن غير مدعوم في هذا المتصفح');
  }
  const salt = cryptoApi.getRandomValues(new Uint8Array(SALT_BYTES));
  const passwordHash = await derivePasswordHash(nextPassword, salt, PASSWORD_ITERATIONS);
  return {
    username: normalizedUsername,
    passwordHash: bytesToBase64(passwordHash),
    passwordSalt: bytesToBase64(salt),
    passwordIterations: PASSWORD_ITERATIONS,
    passwordAlgorithm: PASSWORD_ALGORITHM,
  };
}

export const buildStudentCredentials = buildCredentials;

export async function verifyPassword(credentials, password) {
  if (!isSupportedCredential(credentials) || !password) return false;
  try {
    const salt = base64ToBytes(credentials.passwordSalt);
    const expected = base64ToBytes(credentials.passwordHash);
    const actual = await derivePasswordHash(password, salt, credentials.passwordIterations, expected.byteLength);
    return constantTimeEqual(actual, expected);
  } catch {
    return false;
  }
}

export const verifyStudentPassword = verifyPassword;

export function isSupportedCredential(credentials) {
  return Boolean(
    credentials?.username
    && credentials.passwordHash
    && credentials.passwordSalt
    && credentials.passwordAlgorithm === PASSWORD_ALGORITHM
    && Number.isInteger(credentials.passwordIterations)
    && credentials.passwordIterations > 0,
  );
}

export function assertUniqueUsernames(students) {
  const usernames = new Set();
  for (const student of students) {
    const username = normalizeUsername(student.credentials?.username);
    if (!username) continue;
    if (usernames.has(username)) {
      throw new Error(`اسم المستخدم "${username}" مكرر في بيانات الطلاب`);
    }
    usernames.add(username);
  }
}

async function derivePasswordHash(password, salt, iterations, length = HASH_BYTES) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('التشفير الآمن غير مدعوم في هذا المتصفح');
  }
  const keyMaterial = await subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    keyMaterial,
    length * 8,
  );
  return new Uint8Array(bits);
}

function constantTimeEqual(left, right) {
  if (left.byteLength !== right.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < left.byteLength; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

function bytesToBase64(bytes) {
  if (typeof btoa === 'function') {
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

function base64ToBytes(value) {
  if (typeof atob === 'function') {
    const binary = atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }
  return Uint8Array.from(Buffer.from(value, 'base64'));
}
