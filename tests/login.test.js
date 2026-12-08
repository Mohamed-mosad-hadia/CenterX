import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticateUser, clearSession, getSession, hasPermission } from '../src/services/authService.js';
import { PERMISSIONS, ROLES } from '../src/config/staticFrontendData.js';
import { validateLogin } from '../src/utils/loginValidation.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    values,
  };
}

test('login validation reports required fields and malformed credentials', () => {
  assert.deepEqual(validateLogin({ identifier: '', password: '' }), {
    identifier: 'Enter your username.',
    password: 'Enter your password.',
  });
  assert.equal(validateLogin({ identifier: 'bad@address', password: 'secret123' }).identifier, 'Enter a valid username.');
  assert.equal(validateLogin({ identifier: 'ab', password: 'secret123' }).identifier, 'Username must contain at least 3 characters.');
  assert.equal(validateLogin({ identifier: 'student', password: '123' }).password, 'Password must contain at least 8 characters.');
});

test('valid Latin and Arabic usernames pass frontend validation', () => {
  assert.deepEqual(validateLogin({ identifier: 'student', password: 'secret123' }), {});
  assert.deepEqual(validateLogin({ identifier: 'طالب.01', password: 'secret123' }), {});
});

test('frontend checks the permissions provided by the server', () => {
  assert.equal(hasPermission({ permissions: [PERMISSIONS.MANAGE_TEAM] }, PERMISSIONS.MANAGE_TEAM), true);
  assert.equal(hasPermission({ permissions: [] }, PERMISSIONS.DELETE_STUDENT), false);
});
