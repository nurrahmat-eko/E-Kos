import { prisma } from "../config/prisma.js";
import { logger } from "../config/logger.js";
import { fromDbDate, todayWIB, toDbDate } from "../utils/date.util.js";
import { recordAudit } from "../modules/audit/audit.service.js";
import { createNotification } from "../modules/notifications/notifications.service.js";

const log = logger.child({ job: "markOverdueBills" });
const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

/**
 * Menandai tagihan UNPAID yang dueDate-nya sudah lewat menjadi OVERDUE dan memberi tahu
 * pemiliknya. Idempoten: update bersyarat status UNPAID, jadi tagihan yang sudah OVERDUE,
 * sedang diverifikasi, atau dibayar tidak disentuh.
 */
export async function markOverdueBills() {
  const today = todayWIB();
  const candidates = await prisma.serviceBill.findMany({
    where: { status: "UNPAID", dueDate: { lt: toDbDate(today) } },
    select: { id: true },
  });

  let marked = 0;
  let failed = 0;
  for (const { id } of candidates) {
    try {
      const done = await prisma.$transaction(async (tx) => {
        const { count } = await tx.serviceBill.updateMany({
          where: { id, status: "UNPAID", dueDate: { lt: toDbDate(today) } },
          data: { status: "OVERDUE" },
        });
        if (count === 0) return false;
        const bill = await tx.serviceBill.findUnique({
          where: { id },
          include: { additionalService: { select: { name: true } } },
        });
        await recordAudit(tx, {
          actorId: null,
          action: "BILL_OVERDUE",
          entityType: "ServiceBill",
          entityId: id,
          metadata: {
            userId: bill.userId,
            from: "UNPAID",
            dueDate: fromDbDate(bill.dueDate),
            amount: bill.amount,
          },
        });
        await createNotification(tx, {
          userId: bill.userId,
          type: "BILL_OVERDUE",
          title: "Tagihan terlambat",
          message: `Tagihan ${bill.additionalService.name} (${bill.periodLabel}) jatuh tempo pada ${fromDbDate(bill.dueDate)} dan belum dibayar.`,
          referenceId: id,
        });
        return true;
      }, TX_OPTIONS);
      if (done) marked += 1;
    } catch (err) {
      failed += 1;
      log.error({ err, billId: id }, "Gagal menandai tagihan terlambat");
    }
  }
  log.info({ candidates: candidates.length, marked, failed }, "markOverdueBills selesai");
  return { candidates: candidates.length, marked, failed };
}
