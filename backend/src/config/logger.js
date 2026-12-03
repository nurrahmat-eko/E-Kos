import pino from "pino";
import { env } from "./env.js";

// Jalur yang disensor. `*` hanya mencakup satu tingkat, jadi jalur tingkat atas dan
// tingkat dalam req.body didaftarkan terpisah.
const SENSITIVE_FIELDS = [
  "password",
  "newPassword",
  "confirmPassword",
  "temporaryPassword",
  "destinationNumber",
  "destination_number",
];

export const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
  ...SENSITIVE_FIELDS,
  ...SENSITIVE_FIELDS.map((f) => `*.${f}`),
  ...SENSITIVE_FIELDS.map((f) => `req.body.${f}`),
];

function defaultLevel() {
  if (env.NODE_ENV === "production") return "info";
  // Pengujian otomatis tidak perlu log permintaan.
  if (env.NODE_ENV === "test") return "silent";
  return "debug";
}

/**
 * Membuat logger dengan konfigurasi sensor yang sama. `destination` dan `level` opsional
 * (dipakai pengujian untuk menangkap keluaran).
 */
export function createLogger(destination, level = defaultLevel()) {
  return pino(
    {
      level,
      redact: { paths: REDACT_PATHS, censor: "[REDACTED]" },
    },
    destination,
  );
}

export const logger = createLogger();