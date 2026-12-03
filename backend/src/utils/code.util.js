import { formatInTimeZone } from "date-fns-tz";
import { v4 as uuidv4 } from "uuid";
import { WIB_TIMEZONE } from "./date.util.js";

// Keputusan Implementasi 3.4: <PREFIX>-YYYYMMDD-XXXXXX, tanggal WIB,
// XXXXXX = 6 karakter heksadesimal huruf besar dari UUID.
function generateCode(prefix, date = new Date()) {
  const day = formatInTimeZone(date, WIB_TIMEZONE, "yyyyMMdd");
  const suffix = uuidv4().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `${prefix}-${day}-${suffix}`;
}

export const generateTransactionCode = (date) => generateCode("TRX", date);
export const generateReceiptNumber = (date) => generateCode("RCP", date);
