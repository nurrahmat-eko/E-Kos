import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import { fromDbDate, todayWIB, toDbDate } from "../utils/date.util.js";
import { recordAudit } from "../modules/audit/audit.service.js";
import { createNotification } from "../modules/notifications/notifications.service.js";

const log = logger.child({ job: "expireLeases" });
const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

/**
 * Mengakhiri sewa ACTIVE yang endDate-nya sudah lewat dan tidak punya perpanjangan
 * PENDING_VERIFICATION (BR-19). Room.status sengaja dibiarkan OCCUPIED sampai admin bertindak.
 * Idempoten: sewa yang sudah ENDED tidak ikut terpilih.
 */
export async function expireLeases() {
  const today = todayWIB();
  const candidates = await prisma.lease.findMany({
    where: {
      status: "ACTIVE",
      endDate: { lt: toDbDate(today) },
      paymentTransactions: {
        none: { type: "RENEWAL", status: "PENDING_VERIFICATION" },
      },
    },
    select: { id: true },
  });

  let ended = 0;
  let failed = 0;
  for (const { id } of candidates) {
    try {
      const done = await prisma.$transaction(async (tx) => {
        // Kunci baris lalu periksa ulang, karena admin bisa memutuskan pembayaran
        // atau perpanjangan baru masuk sejak daftar kandidat diambil.
        await tx.$queryRaw`SELECT id FROM leases WHERE id = ${id} FOR UPDATE`;
        const lease = await tx.lease.findFirst({
          where: {
            id,
            status: "ACTIVE",
            endDate: { lt: toDbDate(today) },
            paymentTransactions: {
              none: { type: "RENEWAL", status: "PENDING_VERIFICATION" },
            },
          },
          include: { room: { select: { roomNumber: true } } },
        });
        if (!lease) return false;

        await tx.lease.update({ where: { id }, data: { status: "ENDED" } });
        await recordAudit(tx, {
          actorId: null,
          action: "LEASE_AUTO_ENDED",
          entityType: "Lease",
          entityId: id,
          metadata: {
            userId: lease.userId,
            roomId: lease.roomId,
            endDate: fromDbDate(lease.endDate),
            endedOn: today,
          },
        });
        await createNotification(tx, {
          userId: lease.userId,
          type: "LEASE_AUTO_ENDED",
          title: "Sewa berakhir",
          message: `Masa sewa kamar ${lease.room.roomNumber} berakhir pada ${fromDbDate(lease.endDate)} dan tidak diperpanjang.`,
          referenceId: id,
        });
        return true;
      }, TX_OPTIONS);
      if (done) ended += 1;
    } catch (err) {
      failed += 1;
      log.error({ err, leaseId: id }, "Gagal mengakhiri sewa");
    }
  }
  log.info({ candidates: candidates.length, ended, failed }, "expireLeases selesai");
  return { candidates: candidates.length, ended, failed };
}
