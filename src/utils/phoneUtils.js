export function sanitizePhone(phone = '') {
  return String(phone).replace(/[^0-9+]/g, '');
}

export function formatPhoneForWhatsApp(phone = '') {
  const clean = String(phone).replace(/[^0-9]/g, '');
  if (clean.startsWith('01') && clean.length === 11) return `2${clean}`;
  if (clean.startsWith('201') && clean.length === 12) return clean;
  return clean;
}

export function getWhatsAppUrl(phone, message = '') {
  const formatted = formatPhoneForWhatsApp(phone);
  if (!formatted) return '';
  return `https://wa.me/${formatted}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}
