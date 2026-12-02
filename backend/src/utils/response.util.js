const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Respons sukses sesuai SDD 5.1. `meta` hanya disertakan jika diberikan. */
export function sendSuccess(res, { status = 200, message = "OK", data = null, meta } = {}) {
  const body = { success: true, message, data };
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}

function toPositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n >= 1 ? n : fallback;
}

/** Membaca ?page dan ?limit. Mengembalikan { page, limit, skip, take }. */
export function parsePagination(query = {}) {
  const page = toPositiveInt(query.page, DEFAULT_PAGE);
  const limit = Math.min(toPositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

/** Objek `meta` untuk respons daftar. */
export function buildMeta({ page, limit }, total) {
  return { page, limit, total };
}
