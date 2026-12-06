const WIB_TIMEZONE = 'Asia/Jakarta';

export function formatDateWIB(value) {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: WIB_TIMEZONE,
  }).format(date);
}

export function formatDateTimeWIB(value) {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: WIB_TIMEZONE,
  }).format(date);
  return `${formatted} WIB`;
}

export function getDaysRemaining(endDateStr) {
  if (!endDateStr) return 0;
  const now = new Date();
  const end = new Date(endDateStr);
  const diffMs = end.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function maskAccountNumber(num) {
  if (!num) return '-';
  const clean = String(num).trim();
  if (clean.length <= 4) return clean;
  return `******${clean.slice(-4)}`;
}
