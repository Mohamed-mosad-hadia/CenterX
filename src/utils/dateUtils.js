import { locale, t } from '../i18n/language.js';
const DAY_MS = 86_400_000;

export function getLocalDateIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getDaysSinceCall(dateString, now = new Date()) {
  const callDate = parseDateOnly(dateString);
  if (!callDate) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((today.getTime() - callDate.getTime()) / DAY_MS);
}

export function getCallStatus(dateString, now = new Date()) {
  const days = getDaysSinceCall(dateString, now);
  if (days === null) return { status: 'NEVER', label: t('لم يتم الاتصال بعد'), tone: 'neutral' };
  if (days <= 0) return { status: 'RECENT', label: t('تم الاتصال اليوم'), tone: 'success' };
  if (days === 1) return { status: 'RECENT', label: t('أمس (منذ يوم)'), tone: 'success' };
  if (days <= 3) return { status: 'RECENT', label: t('منذ {} أيام', days), tone: 'success' };
  if (days <= 7) return { status: 'MEDIUM', label: t('منذ {} أيام', days), tone: 'warning' };
  return { status: 'LATE', label: t('متأخر (منذ {} يوم)', days), tone: 'danger' };
}

export function formatTimestamp(date = new Date()) {
  return `${getLocalDateIso(date)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatSaveTime(date = new Date()) {
  return date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
}
