import { prisma } from "../../config/prisma.js";
import { parsePagination } from "../../utils/response.util.js";
import { wibDayBounds } from "../../utils/date.util.js";

// Key yang tidak boleh masuk AuditLog (Aturan Umum butir 8). Dicocokkan tanpa
// memperhatikan huruf besar/kecil dan tanda pemisah.
const SENSITIVE_KEY_PARTS = [
  "password",
  "token",
  "secret",
  "authorization",
  "cookie",
  "destinationnumber",
];

function isSensitiveKey(key) {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, "");
  return SENSITIVE_KEY_PARTS.some((part) => normalized.includes(part));
}

function stripSensitive(value) {
  if (Array.isArray(value)) return value.map(stripSensitive);
  if (value && typeof value === "object") {
    const clean = {};
    for (const [key, inner] of Object.entries(value)) {
      if (!isSensitiveKey(key)) clean[key] = stripSensitive(inner);
    }
    return clean;
  }
  return value;
}

/** Membuang key sensitif dari metadata. Mengembalikan undefined jika kosong. */
export function sanitizeMetadata(metadata) {
  if (metadata == null) return undefined;
  // Round-trip JSON agar Date, Decimal, dan BigInt-safe objek menjadi nilai JSON murni.
  return stripSensitive(JSON.parse(JSON.stringify(metadata)));
}

/**
 * Mencatat AuditLog. `tx` adalah klien transaksi Prisma (atau prisma) agar
 * pencatatan ikut dalam transaksi yang sama dengan perubahan datanya.
 */
export function recordAudit(
  tx,
  { actorId = null, action, entityType, entityId, metadata },
) {
  return tx.auditLog.create({
    data: {
      actorId,
      action,
      entityType,
      entityId: String(entityId),
      metadata: sanitizeMetadata(metadata),
    },
  });
}

/** Daftar AuditLog terbaru lebih dulu. Dipakai endpoint Tahap 13. */
export async function listAuditLogs(filters = {}) {
  const { entityType, action, actorId, dateFrom, dateTo } = filters;
  const pagination = parsePagination(filters);

  const where = {};
  if (entityType) where.entityType = entityType;
  if (action) where.action = action;
  if (actorId) where.actorId = actorId;
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = wibDayBounds(dateFrom).start;
    if (dateTo) where.createdAt.lte = wibDayBounds(dateTo).end;
  }

  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
      include: { actor: { select: { id: true, name: true, email: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, total, pagination };
}
