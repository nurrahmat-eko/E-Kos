/**
 * Penjaga XSS di sisi masukan (defense in depth). API hanya mengirim JSON dan Frontend
 * wajib meng-escape keluaran, tetapi teks bebas yang berisi tag HTML tetap ditolak agar
 * tidak pernah tersimpan di database, laporan CSV/PDF, atau log.
 *
 * Yang ditolak: `<` yang langsung diikuti huruf, `/`, `!`, atau `?` (awal tag, komentar,
 * atau deklarasi HTML). Parser HTML hanya mengenali tag jika karakter itu menempel pada
 * `<`, jadi tanda `<` biasa seperti "suhu < 20" atau "< dan >" tetap diterima.
 */
const HTML_TAG_PATTERN = /<[a-zA-Z!/?]/;

// Password boleh berisi karakter apa pun dan tidak pernah ditampilkan kembali.
const EXEMPT_KEYS = new Set(["password", "newPassword", "confirmPassword"]);

export function containsHtmlTag(text) {
  return HTML_TAG_PATTERN.test(text);
}

/**
 * Menelusuri nilai hasil parse Zod dan mengembalikan path setiap string yang berisi tag
 * HTML, dalam format `details` yang sama dengan VALIDATION_ERROR dari Zod.
 */
export function findHtmlFields(value, path = []) {
  if (typeof value === "string") {
    return containsHtmlTag(value)
      ? [{ path: path.join("."), message: "Teks tidak boleh berisi tag HTML." }]
      : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => findHtmlFields(v, [...path, i]));
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.entries(value).flatMap(([k, v]) =>
      EXEMPT_KEYS.has(k) ? [] : findHtmlFields(v, [...path, k]),
    );
  }
  return [];
}
