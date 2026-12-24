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

/**
 * Menambahkan bulan kalender penuh pada tanggal (YYYY-MM-DD atau ISO date)
 * dengan pemotongan akhir bulan (mis. 31 Jan + 1 bln -> 28/29 Feb).
 */
export function addCalendarMonths(dateStr, months) {
  if (!dateStr) return '';
  const ymd = String(dateStr).slice(0, 10);
  if (!DATE_ONLY_REGEX.test(ymd)) return '';
  const [yearStr, monthStr, dayStr] = ymd.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);

  const targetMonthTotal = monthIdx + Number(months || 0);
  const targetYear = year + Math.floor(targetMonthTotal / 12);
  const targetMonthIdx = ((targetMonthTotal % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonthIdx + 1, 0)).getUTCDate();
  const finalDay = Math.min(day, lastDay);

  return `${String(targetYear).padStart(4, '0')}-${String(targetMonthIdx + 1).padStart(2, '0')}-${String(finalDay).padStart(2, '0')}`;
}

/**
 * Menghitung persentase waktu sewa yang sudah berjalan (0..100) berdasarkan
 * awal hari WIB pada startDate hingga akhir hari WIB pada endDate.
 */
export function getLeaseProgressPercent(startDateStr, endDateStr, now = new Date()) {
  if (!startDateStr || !endDateStr) return 0;
  const startYmd = String(startDateStr).slice(0, 10);
  const endYmd = String(endDateStr).slice(0, 10);
  const start = DATE_ONLY_REGEX.test(startYmd)
    ? new Date(`${startYmd}T00:00:00+07:00`)
    : new Date(startDateStr);
  const end = DATE_ONLY_REGEX.test(endYmd)
    ? new Date(`${endYmd}T23:59:59+07:00`)
    : new Date(endDateStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const totalMs = end.getTime() - start.getTime();
  if (totalMs <= 0) return 100;
  const elapsedMs = now.getTime() - start.getTime();
  return Math.max(0, Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
}

export function maskAccountNumber(num) {
  if (!num) return '-';
  const clean = String(num).trim();
  if (clean.length <= 4) return clean;
  return `******${clean.slice(-4)}`;
}
