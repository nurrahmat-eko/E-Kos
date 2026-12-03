import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import {
  generateReceiptNumber,
  generateTransactionCode,
} from "../../utils/code.util.js";
import {
  calculateEndDate,
  formatWIB,
  fromDbDate,
  toDbDate,
  todayWIB,
} from "../../utils/date.util.js";
import {
  assertAllowedFile,
  FILE_TYPES,
  removeFileSafe,
  savePrivateFile,
  toFileUrl,
} from "../../utils/file.util.js";
import { calculateTotalRent } from "../../utils/pricing.util.js";
import { recordAudit } from "../audit/audit.service.js";
import { createNotification } from "../notifications/notifications.service.js";

export const SIMULATION_LABEL = "TRANSAKSI SIMULASI (MVP)";
const PROOF_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG, FILE_TYPES.PDF];
const OVERDUE_REVIEW_MS = 24 * 60 * 60 * 1000;
// Batas waktu transaksi interaktif. Waktu menunggu kunci baris ikut dihitung.
const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

const TYPE_LABELS = {
  INITIAL_RENT: "Sewa Awal",
  RENEWAL: "Perpanjangan Sewa",
  SERVICE_BILL: "Tagihan Layanan",
};

const ERR = {
  roomTaken: () =>
    new AppError(
      409,
      "ROOM_UNAVAILABLE",
      "Maaf, kamar ini baru saja dipesan oleh pengguna lain. Silakan pilih kamar lain.",
    ),
  roomUnavailable: () =>
    new AppError(
      409,
      "ROOM_UNAVAILABLE",
      "Kamar tidak tersedia untuk disewa. Silakan pilih kamar lain.",
    ),
  pendingExists: () =>
    new AppError(
      409,
      "PENDING_PAYMENT_EXISTS",
      "Anda masih memiliki pembayaran sewa awal yang menunggu verifikasi. Batalkan transaksi sebelumnya atau tunggu keputusan admin.",
    ),
  idNumberInUse: () =>
    new AppError(
      409,
      "IDENTITY_NUMBER_IN_USE",
      "Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin.",
    ),
  alreadyTenant: () =>
    new AppError(
      409,
      "ALREADY_ACTIVE_TENANT",
      "Akun ini sudah memiliki sewa aktif.",
    ),
  invalidProof: () =>
    new AppError(
      400,
      "INVALID_FILE",
      "Bukti pembayaran harus berformat JPG, PNG, atau PDF dengan ukuran maksimal 5 MB.",
    ),
  notPending: () =>
    new AppError(
      409,
      "PAYMENT_NOT_PENDING",
      "Transaksi ini sudah tidak menunggu verifikasi.",
    ),
  notFound: () => new AppError(404, "NOT_FOUND", "Transaksi tidak ditemukan."),
  forbidden: () =>
    new AppError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki akses ke transaksi ini.",
    ),
};

// ---------- Helper bersama ----------

/** Nama constraint unik dari error Prisma P2002 (bentuk meta berbeda antar driver). */
function violatedConstraint(err) {
  if (err?.code !== "P2002") return null;
  const text = `${JSON.stringify(err.meta ?? {})} ${err.message ?? ""}`;
  return text.match(/uq_[a-z_]+/)?.[0] ?? "unknown";
}

/** Mengunci baris transaksi pembayaran (SELECT ... FOR UPDATE) dan memuatnya. */
async function lockPayment(tx, id) {
  const [locked] =
    await tx.$queryRaw`SELECT id FROM payment_transactions WHERE id = ${id} FOR UPDATE`;
  if (!locked) throw ERR.notFound();
  return tx.paymentTransaction.findUnique({ where: { id } });
}

async function lockRoom(tx, id) {
  const [room] = await tx.$queryRaw`
    SELECT id, status::text AS status, room_type_id AS "roomTypeId", room_number AS "roomNumber"
    FROM rooms WHERE id = ${id} FOR UPDATE`;
  return room ?? null;
}

/** BR-11: nomor identitas dipakai pada sewa ACTIVE akun lain. */
async function isIdNumberInActiveLease(tx, idNumber, userId) {
  const count = await tx.lease.count({
    where: {
      status: "ACTIVE",
      userId: { not: userId },
      user: { identityDocuments: { some: { isCurrent: true, idNumber } } },
    },
  });
  return count > 0;
}

async function updateReceiptSnapshot(tx, paymentId, patch) {
  const receipt = await tx.transactionReceipt.findUnique({
    where: { paymentTransactionId: paymentId },
  });
  if (!receipt) return;
  await tx.transactionReceipt.update({
    where: { id: receipt.id },
    data: { summarySnapshot: { ...receipt.summarySnapshot, ...patch } },
  });
}

/**
 * Efek pelepasan saat transaksi PENDING_VERIFICATION dibatalkan atau ditolak (SRS-4.3, SRS-4.4):
 * - INITIAL_RENT: kamar LOCKED -> AVAILABLE.
 * - SERVICE_BILL: tagihan PENDING_VERIFICATION -> UNPAID (hari ini <= jatuh tempo) atau OVERDUE.
 * - RENEWAL: jika hari ini (WIB) > Lease.endDate, sewa ACTIVE -> ENDED.
 * Dipanggil di dalam transaksi `tx`. Baris pembayaran harus sudah dikunci pemanggil.
 */
export async function releasePendingPayment(
  tx,
  payment,
  { actorId = null } = {},
) {
  const today = todayWIB();

  if (payment.type === "INITIAL_RENT" && payment.roomId) {
    await lockRoom(tx, payment.roomId);
    await tx.room.updateMany({
      where: { id: payment.roomId, status: "LOCKED" },
      data: { status: "AVAILABLE" },
    });
    return;
  }

  if (payment.type === "SERVICE_BILL" && payment.serviceBillId) {
    const bill = await tx.serviceBill.findUnique({
      where: { id: payment.serviceBillId },
    });
    if (bill?.status === "PENDING_VERIFICATION") {
      await tx.serviceBill.update({
        where: { id: bill.id },
        data: {
          status: today <= fromDbDate(bill.dueDate) ? "UNPAID" : "OVERDUE",
        },
      });
    }
    return;
  }

  if (payment.type === "RENEWAL" && payment.leaseId) {
    const lease = await tx.lease.findUnique({ where: { id: payment.leaseId } });
    if (lease?.status === "ACTIVE" && today > fromDbDate(lease.endDate)) {
      await tx.lease.update({
        where: { id: lease.id },
        data: { status: "ENDED" },
      });
      await recordAudit(tx, {
        actorId,
        action: "LEASE_ENDED",
        entityType: "Lease",
        entityId: lease.id,
        metadata: {
          reason: "RENEWAL_RELEASED_AFTER_END_DATE",
          paymentId: payment.id,
          endDate: fromDbDate(lease.endDate),
        },
      });
      await createNotification(tx, {
        userId: lease.userId,
        type: "LEASE_ENDED",
        title: "Sewa berakhir",
        message:
          "Perpanjangan tidak dilanjutkan dan tanggal akhir sewa sudah lewat, sehingga sewa Anda berakhir.",
        referenceId: lease.id,
      });
    }
  }
}

// ---------- Serialisasi ----------

function serializePayment(p) {
  return {
    id: p.id,
    transactionCode: p.transactionCode,
    type: p.type,
    status: p.status,
    amount: p.amount,
    durationMonths: p.durationMonths,
    paymentMethod: p.paymentMethod,
    isSimulation: p.isSimulation,
    roomId: p.roomId,
    roomNumber: p.room?.roomNumber ?? null,
    leaseId: p.leaseId,
    serviceBillId: p.serviceBillId,
    rejectionReason: p.rejectionReason,
    proofFileUrl: toFileUrl(p.proofFilePath),
    receiptNumber: p.receipt?.receiptNumber ?? null,
    submittedAt: p.submittedAt,
    decidedAt: p.decidedAt,
  };
}

const listInclude = {
  room: { select: { roomNumber: true } },
  receipt: { select: { receiptNumber: true } },
};

// ---------- Sewa awal ----------

export async function submitInitialRentPayment(
  userId,
  { roomId, durationMonths, ruleAcknowledged, paymentMethod },
  file,
) {
  // 1. Pra-transaksi (sebelum kunci kamar). Identitas APPROVED sudah dicek middleware.
  const [activeLeases, identity] = await Promise.all([
    prisma.lease.count({ where: { userId, status: "ACTIVE" } }),
    prisma.identityDocument.findFirst({
      where: { userId, isCurrent: true },
      orderBy: { version: "desc" },
    }),
  ]);
  if (activeLeases > 0) throw ERR.alreadyTenant();
  if (ruleAcknowledged !== true) {
    throw new AppError(
      400,
      "RULE_NOT_ACKNOWLEDGED",
      "Anda wajib menyetujui peraturan kos sebelum membayar.",
    );
  }
  const pending = await prisma.paymentTransaction.count({
    where: { userId, type: "INITIAL_RENT", status: "PENDING_VERIFICATION" },
  });
  if (pending > 0) throw ERR.pendingExists();

  let proof;
  try {
    proof = assertAllowedFile(file, PROOF_TYPES);
  } catch {
    throw ERR.invalidProof();
  }

  // 2. Transaksi atomik.
  let savedPath = null;
  try {
    return await prisma.$transaction(async (tx) => {
      const room = await lockRoom(tx, roomId);
      if (!room) throw new AppError(404, "NOT_FOUND", "Kamar tidak ditemukan.");
      if (room.status !== "AVAILABLE") {
        throw room.status === "MAINTENANCE"
          ? ERR.roomUnavailable()
          : ERR.roomTaken();
      }

      if (await isIdNumberInActiveLease(tx, identity.idNumber, userId))
        throw ERR.idNumberInUse();

      const roomType = await tx.roomType.findUnique({
        where: { id: room.roomTypeId },
        include: { rentalPrice: true },
      });
      if (!roomType.rentalPrice) {
        throw new AppError(
          409,
          "PRICE_NOT_SET",
          "Harga kamar belum ditetapkan admin.",
        );
      }
      const monthlyPrice = roomType.rentalPrice.monthlyPrice;
      const discount =
        durationMonths === 1
          ? null
          : await tx.discount.findUnique({ where: { durationMonths } });
      const discountPercent = discount ? Number(discount.discountPercent) : 0;
      const amount = calculateTotalRent(
        monthlyPrice,
        durationMonths,
        discountPercent,
      );

      const houseRule = await tx.houseRule.findFirst({
        orderBy: { version: "desc" },
      });
      if (!houseRule)
        throw new AppError(
          500,
          "INTERNAL_ERROR",
          "Peraturan kos belum diterbitkan.",
        );

      savedPath = await savePrivateFile("payments", file.buffer, proof.ext);

      await tx.room.update({
        where: { id: roomId },
        data: { status: "LOCKED" },
      });

      const now = new Date();
      const payment = await tx.paymentTransaction.create({
        data: {
          transactionCode: generateTransactionCode(now),
          userId,
          type: "INITIAL_RENT",
          roomId,
          durationMonths,
          amount,
          paymentMethod,
          proofFilePath: savedPath,
          status: "PENDING_VERIFICATION",
          isSimulation: true,
          submittedAt: now,
        },
      });
      await tx.ruleAcknowledgment.create({
        data: {
          userId,
          houseRuleId: houseRule.id,
          paymentTransactionId: payment.id,
          acknowledgedAt: now,
        },
      });

      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
      const receipt = await tx.transactionReceipt.create({
        data: {
          paymentTransactionId: payment.id,
          receiptNumber: generateReceiptNumber(now),
          generatedAt: now,
          summarySnapshot: {
            transactionCode: payment.transactionCode,
            type: payment.type,
            typeLabel: TYPE_LABELS[payment.type],
            recordedAtWIB: formatWIB(now),
            user,
            room: {
              id: roomId,
              roomNumber: room.roomNumber,
              roomType: roomType.name,
            },
            durationMonths,
            monthlyPrice,
            discountPercent,
            amount,
            paymentMethod,
            houseRuleVersion: houseRule.version,
            status: payment.status,
            isSimulation: true,
            label: SIMULATION_LABEL,
          },
        },
      });

      await recordAudit(tx, {
        actorId: userId,
        action: "PAYMENT_SUBMITTED",
        entityType: "PaymentTransaction",
        entityId: payment.id,
        metadata: {
          type: payment.type,
          roomId,
          durationMonths,
          amount,
          houseRuleVersion: houseRule.version,
        },
      });

      return {
        id: payment.id,
        transactionCode: payment.transactionCode,
        type: payment.type,
        amount: payment.amount,
        status: payment.status,
        isSimulation: payment.isSimulation,
        receiptNumber: receipt.receiptNumber,
        proofFileUrl: toFileUrl(savedPath),
      };
    }, TX_OPTIONS);
  } catch (err) {
    // 3. Rollback otomatis oleh Prisma; berkas yang sudah ditulis wajib dihapus (NFR-06).
    if (savedPath) await removeFileSafe(savedPath);
    const constraint = violatedConstraint(err);
    if (constraint === "uq_tx_pending_initial_room") throw ERR.roomTaken();
    if (constraint === "uq_tx_pending_initial_user") throw ERR.pendingExists();
    throw err;
  }
}

// ---------- Pembatalan mandiri ----------

export async function cancelPayment(userId, id) {
  return prisma.$transaction(async (tx) => {
    const payment = await lockPayment(tx, id);
    if (payment.userId !== userId) throw ERR.forbidden();
    if (payment.status !== "PENDING_VERIFICATION") throw ERR.notPending();

    await tx.paymentTransaction.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
    await releasePendingPayment(tx, payment, { actorId: userId });
    await updateReceiptSnapshot(tx, id, { status: "CANCELLED" });
    await recordAudit(tx, {
      actorId: userId,
      action: "PAYMENT_CANCELLED",
      entityType: "PaymentTransaction",
      entityId: id,
      metadata: { type: payment.type, from: payment.status, to: "CANCELLED" },
    });
    return { id, status: "CANCELLED" };
  }, TX_OPTIONS);
}

// ---------- Keputusan admin ----------

async function approveInitialRent(tx, adminId, payment) {
  const room = await lockRoom(tx, payment.roomId);
  if (!room || room.status !== "LOCKED") {
    throw new AppError(
      409,
      "INVALID_STATUS_TRANSITION",
      "Kamar tidak dalam status terkunci untuk transaksi ini.",
    );
  }

  const activeLeases = await tx.lease.count({
    where: { userId: payment.userId, status: "ACTIVE" },
  });
  if (activeLeases > 0) throw ERR.alreadyTenant();
  const identity = await tx.identityDocument.findFirst({
    where: { userId: payment.userId, isCurrent: true },
    orderBy: { version: "desc" },
  });
  if (
    identity &&
    (await isIdNumberInActiveLease(tx, identity.idNumber, payment.userId))
  ) {
    throw ERR.idNumberInUse();
  }

  const today = todayWIB();
  const endDate = calculateEndDate(today, payment.durationMonths);
  const lease = await tx.lease.create({
    data: {
      userId: payment.userId,
      roomId: payment.roomId,
      startDate: toDbDate(today),
      anchorDate: toDbDate(today),
      accumulatedMonths: payment.durationMonths,
      endDate: toDbDate(endDate),
      status: "ACTIVE",
      isManual: false,
    },
  });
  await tx.room.update({
    where: { id: payment.roomId },
    data: { status: "OCCUPIED" },
  });

  await recordAudit(tx, {
    actorId: adminId,
    action: "LEASE_CREATED",
    entityType: "Lease",
    entityId: lease.id,
    metadata: {
      paymentId: payment.id,
      roomId: payment.roomId,
      startDate: today,
      endDate,
      accumulatedMonths: payment.durationMonths,
    },
  });
  return { leaseId: lease.id, period: { startDate: today, endDate } };
}

export async function decidePayment(
  adminId,
  id,
  { status: nextStatus, rejectionReason },
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // Kunci baris transaksi lebih dulu, kamar sesudahnya (urutan kunci tetap: cegah deadlock).
      const payment = await lockPayment(tx, id);
      if (payment.status !== "PENDING_VERIFICATION") throw ERR.notPending();

      const decidedAt = new Date();
      if (nextStatus === "APPROVED") {
        if (payment.type !== "INITIAL_RENT") {
          // Cabang RENEWAL (Tahap 9) dan SERVICE_BILL (Tahap 11) belum tersedia.
          throw new AppError(
            409,
            "INVALID_STATUS_TRANSITION",
            `Persetujuan transaksi ${payment.type} belum didukung.`,
          );
        }
        const { leaseId, period } = await approveInitialRent(
          tx,
          adminId,
          payment,
        );
        await tx.paymentTransaction.update({
          where: { id },
          data: { status: "APPROVED", decidedBy: adminId, decidedAt, leaseId },
        });
        await updateReceiptSnapshot(tx, id, {
          status: "APPROVED",
          period,
          decidedAtWIB: formatWIB(decidedAt),
        });
        await recordAudit(tx, {
          actorId: adminId,
          action: "PAYMENT_APPROVED",
          entityType: "PaymentTransaction",
          entityId: id,
          metadata: {
            type: payment.type,
            userId: payment.userId,
            amount: payment.amount,
            leaseId,
          },
        });
        await createNotification(tx, {
          userId: payment.userId,
          type: "PAYMENT_APPROVED",
          title: "Pembayaran disetujui",
          message: `Pembayaran ${payment.transactionCode} disetujui. Sewa Anda aktif sampai ${period.endDate}.`,
          referenceId: id,
        });
        return { id, status: "APPROVED", leaseId };
      }

      await tx.paymentTransaction.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectionReason,
          decidedBy: adminId,
          decidedAt,
        },
      });
      await releasePendingPayment(tx, payment, { actorId: adminId });
      await updateReceiptSnapshot(tx, id, {
        status: "REJECTED",
        rejectionReason,
        decidedAtWIB: formatWIB(decidedAt),
      });
      await recordAudit(tx, {
        actorId: adminId,
        action: "PAYMENT_REJECTED",
        entityType: "PaymentTransaction",
        entityId: id,
        metadata: {
          type: payment.type,
          userId: payment.userId,
          rejectionReason,
        },
      });
      await createNotification(tx, {
        userId: payment.userId,
        type: "PAYMENT_REJECTED",
        title: "Pembayaran ditolak",
        message: `Pembayaran ${payment.transactionCode} ditolak: ${rejectionReason}.`,
        referenceId: id,
      });
      return { id, status: "REJECTED" };
    }, TX_OPTIONS);
  } catch (err) {
    const constraint = violatedConstraint(err);
    if (constraint === "uq_leases_active_user") throw ERR.alreadyTenant();
    if (constraint === "uq_leases_active_room") throw ERR.roomUnavailable();
    throw err;
  }
}

// ---------- Daftar dan bukti ----------

export async function listMyPayments(userId, { type, status, page, limit }) {
  const where = { userId };
  if (type) where.type = type;
  if (status) where.status = status;
  const [rows, total] = await Promise.all([
    prisma.paymentTransaction.findMany({
      where,
      include: listInclude,
      orderBy: { submittedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.paymentTransaction.count({ where }),
  ]);
  return { items: rows.map(serializePayment), total };
}

export async function listAdminPayments({ type, status, page, limit }) {
  const where = {};
  if (type) where.type = type;
  if (status) where.status = status;
  const [rows, total] = await Promise.all([
    prisma.paymentTransaction.findMany({
      where,
      include: {
        ...listInclude,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { submittedAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.paymentTransaction.count({ where }),
  ]);
  const now = Date.now();
  const items = rows.map((p) => ({
    ...serializePayment(p),
    user: p.user,
    // BR-06 / K-03: ditandai "Terlambat ditinjau" jika menunggu lebih dari 24 jam. Dihitung saat query.
    isOverdueReview:
      p.status === "PENDING_VERIFICATION" &&
      now - p.submittedAt.getTime() > OVERDUE_REVIEW_MS,
  }));
  return { items, total };
}

export async function getReceipt(user, id) {
  const payment = await prisma.paymentTransaction.findUnique({
    where: { id },
    include: { receipt: true },
  });
  if (!payment) throw ERR.notFound();
  if (user.role !== "ADMIN" && payment.userId !== user.id)
    throw ERR.forbidden();
  if (!payment.receipt)
    throw new AppError(404, "NOT_FOUND", "Bukti transaksi tidak ditemukan.");

  const summary = payment.receipt.summarySnapshot ?? {};
  return {
    receiptNumber: payment.receipt.receiptNumber,
    transactionCode: payment.transactionCode,
    type: payment.type,
    amount: payment.amount,
    // Status terkini dibaca dari transaksi, bukan dari snapshot.
    status: payment.status,
    isSimulation: payment.isSimulation,
    label: SIMULATION_LABEL,
    recordedAtWIB: formatWIB(payment.submittedAt),
    generatedAt: payment.receipt.generatedAt,
    summary: { ...summary, status: payment.status },
  };
}
