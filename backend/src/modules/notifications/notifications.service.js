import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";

/**
 * Membuat notifikasi portal. `tx` adalah klien transaksi Prisma agar notifikasi
 * ditulis dalam transaksi yang sama dengan perubahan datanya.
 */
export function createNotification(
  tx,
  { userId, type, title, message, referenceId = null },
) {
  return tx.notification.create({
    data: { userId, type, title, message, referenceId },
  });
}

export async function listMyNotifications(userId, { isRead, page, limit }) {
  const where = { userId };
  if (isRead !== undefined) where.isRead = isRead;
  const [items, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
  ]);
  return { items, total };
}

/** Hanya pemilik; notifikasi milik orang lain diperlakukan sebagai tidak ada (404). */
export async function markAsRead(userId, id) {
  const { count } = await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
  if (count === 0) {
    throw new AppError(404, "NOT_FOUND", "Notifikasi tidak ditemukan.");
  }
  return { id, isRead: true };
}

export async function markAllAsRead(userId) {
  const { count } = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { updated: count };
}

