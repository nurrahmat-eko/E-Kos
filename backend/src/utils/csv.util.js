/**
 * Utilitas CSV tanpa pustaka. Hasil diawali BOM UTF-8 agar Excel membaca huruf non-ASCII,
 * memakai CRLF, dan menetralkan formula injection pada sel teks.
 */
const BOM = "\uFEFF";
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Mengubah satu nilai menjadi sel CSV yang aman. */
export function toCsvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (typeof value === "number") return String(value);
  let text = value instanceof Date ? value.toISOString() : String(value);
  // Hanya teks yang diawali karakter formula yang diberi apostrof pelindung.
  if (FORMULA_PREFIX.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** columns: [{ key, label }], rows: array objek. Mengembalikan string CSV lengkap. */
export function buildCsv(columns, rows) {
  const lines = [columns.map((c) => toCsvCell(c.label)).join(",")];
  for (const row of rows) {
    lines.push(columns.map((c) => toCsvCell(row[c.key])).join(","));
  }
  return BOM + lines.join("\r\n") + "\r\n";
}
