const VISIBLE_DIGITS = 4;

/** Menyensor nomor tujuan refund, hanya 4 karakter terakhir yang terlihat. */
export function maskDestinationNumber(value) {
  const text = String(value ?? "");
  if (text.length <= VISIBLE_DIGITS) return "*".repeat(text.length);
  return "*".repeat(text.length - VISIBLE_DIGITS) + text.slice(-VISIBLE_DIGITS);
}
