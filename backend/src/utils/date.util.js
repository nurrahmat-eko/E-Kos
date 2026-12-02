import { toZonedTime, formatInTimeZone } from "date-fns-tz";

export const WIB_TIMEZONE = "Asia/Jakarta";
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Mengurai "yyyy-MM-dd" menjadi komponen dan menolak tanggal kalender yang tidak ada.
function parseDateString(str) {
  const match = typeof str === "string" ? DATE_PATTERN.exec(str) : null;
  if (!match) {
    throw new RangeError(`Format tanggal harus yyyy-MM-dd: ${str}`);
  }
  const [year, month, day] = [match[1], match[2], match[3]].map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new RangeError(`Tanggal tidak valid: ${str}`);
  }
  return { year, month, day };
}

function formatParts(year, month, day) {
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

// Menerima string "yyyy-MM-dd" atau Date kolom @db.Date, mengembalikan string.
function toDateString(value) {
  return value instanceof Date ? fromDbDate(value) : value;
}

/** Tanggal hari ini di WIB, "yyyy-MM-dd". */
export function todayWIB() {
  return formatInTimeZone(new Date(), WIB_TIMEZONE, "yyyy-MM-dd");
}

/** "yyyy-MM-dd" -> Date UTC tengah malam untuk kolom @db.Date. */
export function toDbDate(str) {
  const { year, month, day } = parseDateString(str);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Date kolom @db.Date -> "yyyy-MM-dd". */
export function fromDbDate(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Tambah n bulan kalender (UTC) dan potong ke hari terakhir bulan tujuan.
 * 31 Jan + 1 = 28/29 Feb, 31 Jan + 2 = 31 Mar.
 */
export function addCalendarMonths(str, n) {
  const { year, month, day } = parseDateString(toDateString(str));
  const totalMonths = year * 12 + (month - 1) + n;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths - targetYear * 12;
  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();
  return formatParts(targetYear, targetMonth + 1, Math.min(day, lastDay));
}

/** Tanggal berakhir sewa = anchorDate + accumulatedMonths bulan kalender. */
export function calculateEndDate(anchorDate, accumulatedMonths) {
  return addCalendarMonths(anchorDate, accumulatedMonths);
}

/** Selisih hari kalender (b - a). Positif jika b setelah a. */
export function diffDays(a, b) {
  const first = toDbDate(toDateString(a));
  const second = toDbDate(toDateString(b));
  return Math.round((second.getTime() - first.getTime()) / MS_PER_DAY);
}

/** Date yang field lokalnya (getHours dst.) menunjukkan waktu WIB saat ini. */
export function nowWIB() {
  return toZonedTime(new Date(), WIB_TIMEZONE);
}

/** Format timestamp ke WIB, bawaan "yyyy-MM-dd HH:mm:ss". */
export function formatWIB(date, pattern = "yyyy-MM-dd HH:mm:ss") {
  return formatInTimeZone(date, WIB_TIMEZONE, pattern);
}

/** Batas awal dan akhir satu hari WIB ("yyyy-MM-dd") sebagai instan UTC. */
export function wibDayBounds(str) {
  parseDateString(str);
  return {
    start: new Date(`${str}T00:00:00.000+07:00`),
    end: new Date(`${str}T23:59:59.999+07:00`),
  };
}
