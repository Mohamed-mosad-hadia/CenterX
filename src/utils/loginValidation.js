export function validateLogin(values) {
  const errors = {};
  const identifier = values.identifier?.trim() || '';
  const password = values.password || '';

  if (!identifier) {
    errors.identifier = 'Enter your username.';
  } else if (identifier.length < 3) {
    errors.identifier = 'Username must contain at least 3 characters.';
  } else if (identifier.length > 32 || !/^[\p{L}\p{N}._-]+$/u.test(identifier)) {
    errors.identifier = 'Enter a valid username.';
  }

  if (!password) {
    errors.password = 'Enter your password.';
  } else if (password.length < 8) {
    errors.password = 'Password must contain at least 8 characters.';
  }

  return errors;
}

export function hasLoginErrors(errors) {
  return Object.keys(errors).length > 0;
}
