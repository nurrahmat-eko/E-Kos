import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import {
  addCalendarMonths,
  fromDbDate,
  todayWIB,
  toDbDate,
  wibDayBounds,
} from "../utils/date.util.js";
import { createNotification } from "../modules/notifications/notifications.service.js";

const log = logger.child({ job: "leaseReminder" });
const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

const REMINDERS = [
  { daysBefore: 7, type: "LEASE_REMINDER_H7", label: "7 hari" },
  { daysBefore: 3, type: "LEASE_REMINDER_H3", label: "3 hari" },
];

function addDays(dateStr, n) {
  const d = toDbDate(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return fromDbDate(d);
}

/**
 * Pengingat masa sewa H-7 dan H-3 untuk sewa ACTIVE. Idempoten: satu lease tidak
 * menerima notifikasi bertipe sama dua kali pada hari WIB yang sama.
 */
export async function leaseReminder() {
  const today = todayWIB();
  const { start, end } = wibDayBounds(today);
  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const { daysBefore, type, label } of REMINDERS) {
    const targetDate = addDays(today, daysBefore);
    const leases = await prisma.lease.findMany({
      where: { status: "ACTIVE", endDate: toDbDate(targetDate) },
      include: { room: { select: { roomNumber: true } } },
    });
    for (const lease of leases) {
      try {
        const done = await prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT id FROM leases WHERE id = ${lease.id} FOR UPDATE`;
          const existing = await tx.notification.findFirst({
            where: {
              type,
              referenceId: lease.id,
              createdAt: { gte: start, lte: end },
            },
            select: { id: true },
          });
          if (existing) return false;
          await createNotification(tx, {
            userId: lease.userId,
            type,
            title: `Sewa berakhir ${label} lagi`,
            message: `Masa sewa kamar ${lease.room.roomNumber} berakhir pada ${fromDbDate(lease.endDate)}. Perpanjang sebelum tanggal tersebut jika ingin melanjutkan.`,
            referenceId: lease.id,
          });
          return true;
        }, TX_OPTIONS);
        if (done) created += 1;
        else skipped += 1;
      } catch (err) {
        failed += 1;
        log.error({ err, leaseId: lease.id, type }, "Gagal membuat pengingat");
      }
    }
  }
  log.info({ created, skipped, failed }, "leaseReminder selesai");
  return { created, skipped, failed };
}
