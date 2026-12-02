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
