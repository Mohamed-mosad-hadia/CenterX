import { arabic, english } from './messages.js';

export function language() {
  return typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'ar';
}

export function locale() {
  return language() === 'en' ? 'en-GB' : 'ar-EG';
}

export function t(text, ...values) {
  if (typeof text !== 'string') return text;
  const messages = language() === 'en' ? english : arabic;
  const translated = Object.hasOwn(messages, text) ? messages[text] : text;
  if (!values.length) return translated;
  let index = 0;
  return translated.replace(/\{\}/g, () => String(values[index++] ?? ''));
}
