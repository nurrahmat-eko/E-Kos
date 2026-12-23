const WIB_TIMEZONE = 'Asia/Jakarta';
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getTodayWIB(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WIB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function formatDateWIB(value) {
  if (!value) return '-';
  const date =
    typeof value === 'string' && DATE_ONLY_REGEX.test(value)
      ? new Date(`${value}T00:00:00+07:00`)
      : value instanceof Date
        ? value
        : new Date(value);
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

export function getDaysRemaining(endDateStr, now = new Date()) {
  if (!endDateStr) return 0;
  const end =
    typeof endDateStr === 'string' && DATE_ONLY_REGEX.test(endDateStr)
      ? new Date(`${endDateStr}T23:59:59+07:00`)
      : endDateStr instanceof Date
        ? endDateStr
        : new Date(endDateStr);
  if (Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function maskAccountNumber(num) {
  if (!num) return '-';
  const clean = String(num).trim();
  if (clean.length <= 4) return clean;
  return `******${clean.slice(-4)}`;
}
