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

/** Persetujuan peraturan (BR-15) dan bukti transaksi (BR-13) untuk transaksi sewa baru. */
async function createReceiptAndAcknowledgment(
  tx,
  { payment, houseRule, now, details },
) {
  // Tagihan layanan tidak memerlukan persetujuan peraturan (SRS-8.2), jadi houseRule boleh null.
  if (houseRule) {
    await tx.ruleAcknowledgment.create({
      data: {
        userId: payment.userId,
        houseRuleId: houseRule.id,
        paymentTransactionId: payment.id,
        acknowledgedAt: now,
      },
    });
  }
  const user = await tx.user.findUnique({
    where: { id: payment.userId },
    select: { name: true, email: true },
  });
  return tx.transactionReceipt.create({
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
        ...details,
        amount: payment.amount,
        paymentMethod: payment.paymentMethod,
        houseRuleVersion: houseRule?.version ?? null,
        status: payment.status,
        isSimulation: true,
        label: SIMULATION_LABEL,
      },
    },
  });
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
      const receipt = await createReceiptAndAcknowledgment(tx, {
        payment,
        houseRule,
        now,
        details: {
          room: {
            id: roomId,
            roomNumber: room.roomNumber,
            roomType: roomType.name,
          },
          durationMonths,
          monthlyPrice,
          discountPercent,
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

// ---------- Perpanjangan ----------

export async function submitRenewalPayment(
  userId,
  activeLease,
  { durationMonths, ruleAcknowledged, paymentMethod },
  file,
) {
  // 1. Pra-transaksi, urutan mengikuti prompt Tahap 9 dan SRS-6.1.
  const today = todayWIB();
  if (today > fromDbDate(activeLease.endDate)) {
    throw new AppError(
      409,
      "RENEWAL_WINDOW_CLOSED",
      "Masa perpanjangan sudah lewat. Perpanjangan hanya dapat diajukan paling lambat pada tanggal akhir sewa.",
    );
  }
  const guards = await renewalGuards(prisma, activeLease.id);
  if (guards) throw guards;
  if (ruleAcknowledged !== true) {
    throw new AppError(
      400,
      "RULE_NOT_ACKNOWLEDGED",
      "Anda wajib menyetujui peraturan kos sebelum membayar.",
    );
  }
  let proof;
  try {
    proof = assertAllowedFile(file, PROOF_TYPES);
  } catch {
    throw ERR.invalidProof();
  }

  // 2. Transaksi: kunci baris sewa agar tidak bentrok dengan pengajuan refund (Tahap 10).
  let savedPath = null;
  try {
    return await prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw`
        SELECT id FROM leases WHERE id = ${activeLease.id} FOR UPDATE`;
      if (!locked)
        throw new AppError(404, "NOT_FOUND", "Sewa tidak ditemukan.");
      const lease = await tx.lease.findUnique({
        where: { id: activeLease.id },
        include: {
          room: { include: { roomType: { include: { rentalPrice: true } } } },
        },
      });
      if (lease.status !== "ACTIVE") {
        throw new AppError(
          403,
          "NOT_ACTIVE_TENANT",
          "Fitur ini hanya untuk penyewa dengan sewa aktif.",
        );
      }
      if (todayWIB() > fromDbDate(lease.endDate)) {
        throw new AppError(
          409,
          "RENEWAL_WINDOW_CLOSED",
          "Masa perpanjangan sudah lewat.",
        );
      }
      const blocked = await renewalGuards(tx, lease.id);
      if (blocked) throw blocked;

      const rentalPrice = lease.room.roomType.rentalPrice;
      if (!rentalPrice)
        throw new AppError(
          409,
          "PRICE_NOT_SET",
          "Harga kamar belum ditetapkan admin.",
        );
      // Tarif dan diskon yang berlaku saat pembayaran dikirim (BR-18), dikunci di amount.
      const discount =
        durationMonths === 1
          ? null
          : await tx.discount.findUnique({ where: { durationMonths } });
      const discountPercent = discount ? Number(discount.discountPercent) : 0;
      const amount = calculateTotalRent(
        rentalPrice.monthlyPrice,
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
      const now = new Date();
      const payment = await tx.paymentTransaction.create({
        data: {
          transactionCode: generateTransactionCode(now),
          userId,
          type: "RENEWAL",
          roomId: lease.roomId,
          leaseId: lease.id,
          durationMonths,
          amount,
          paymentMethod,
          proofFilePath: savedPath,
          status: "PENDING_VERIFICATION",
          isSimulation: true,
          submittedAt: now,
        },
      });
      const receipt = await createReceiptAndAcknowledgment(tx, {
        payment,
        houseRule,
        now,
        details: {
          room: {
            id: lease.roomId,
            roomNumber: lease.room.roomNumber,
            roomType: lease.room.roomType.name,
          },
          leaseId: lease.id,
          durationMonths,
          monthlyPrice: rentalPrice.monthlyPrice,
          discountPercent,
          period: { startDate: fromDbDate(lease.endDate), endDate: null },
        },
      });
      await recordAudit(tx, {
        actorId: userId,
        action: "PAYMENT_SUBMITTED",
        entityType: "PaymentTransaction",
        entityId: payment.id,
        metadata: {
          type: "RENEWAL",
          leaseId: lease.id,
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
    if (savedPath) await removeFileSafe(savedPath);
    if (violatedConstraint(err) === "uq_tx_pending_renewal_lease")
      throw renewalPendingExists();
    throw err;
  }
}

function renewalPendingExists() {
  return new AppError(
    409,
    "RENEWAL_PENDING_EXISTS",
    "Anda masih memiliki perpanjangan yang menunggu verifikasi. Batalkan transaksi sebelumnya atau tunggu keputusan admin.",
  );
}

/** Blokir perpanjangan ganda dan blokir dua arah dengan refund (BR-18). Mengembalikan error atau null. */
async function renewalGuards(db, leaseId) {
  const pendingRenewals = await db.paymentTransaction.count({
    where: { leaseId, type: "RENEWAL", status: "PENDING_VERIFICATION" },
  });
  if (pendingRenewals > 0) return renewalPendingExists();
  const openRefunds = await db.refundRequest.count({
    where: {
      status: { in: ["PENDING_REVIEW", "UNDER_REVIEW"] },
      paymentTransaction: { leaseId },
    },
  });
  if (openRefunds > 0) {
    return new AppError(
      409,
      "REFUND_IN_PROGRESS",
      "Perpanjangan tidak dapat diajukan karena ada pengajuan refund yang sedang diproses.",
    );
  }
  return null;
}

// ---------- Tagihan layanan ----------

const billNotPayable = () =>
  new AppError(
    409,
    "BILL_NOT_PAYABLE",
    "Tagihan ini tidak dapat dibayar. Hanya tagihan Belum Dibayar atau Terlambat yang dapat dibayar.",
  );

/** SRS-8.2: pemilik tagihan (penyewa maupun mantan penyewa), tanpa persetujuan peraturan. */
export async function submitServiceBillPayment(
  userId,
  billId,
  { paymentMethod },
  file,
) {
  let proof;
  try {
    proof = assertAllowedFile(file, PROOF_TYPES);
  } catch {
    throw ERR.invalidProof();
  }

  let savedPath = null;
  try {
    return await prisma.$transaction(async (tx) => {
      const [locked] =
        await tx.$queryRaw`SELECT id FROM service_bills WHERE id = ${billId} FOR UPDATE`;
      if (!locked)
        throw new AppError(404, "NOT_FOUND", "Tagihan tidak ditemukan.");
      const bill = await tx.serviceBill.findUnique({
        where: { id: billId },
        include: {
          additionalService: true,
          lease: { include: { room: true } },
        },
      });
      if (bill.userId !== userId) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda tidak memiliki akses ke tagihan ini.",
        );
      }
      if (!["UNPAID", "OVERDUE"].includes(bill.status)) throw billNotPayable();

      savedPath = await savePrivateFile("payments", file.buffer, proof.ext);
      await tx.serviceBill.update({
        where: { id: billId },
        data: { status: "PENDING_VERIFICATION" },
      });

      const now = new Date();
      const payment = await tx.paymentTransaction.create({
        data: {
          transactionCode: generateTransactionCode(now),
          userId,
          type: "SERVICE_BILL",
          roomId: bill.lease.roomId,
          leaseId: bill.leaseId,
          serviceBillId: bill.id,
          amount: bill.amount,
          paymentMethod,
          proofFilePath: savedPath,
          status: "PENDING_VERIFICATION",
          isSimulation: true,
          submittedAt: now,
        },
      });
      const receipt = await createReceiptAndAcknowledgment(tx, {
        payment,
        houseRule: null,
        now,
        details: {
          room: {
            id: bill.lease.roomId,
            roomNumber: bill.lease.room.roomNumber,
          },
          leaseId: bill.leaseId,
          service: {
            name: bill.additionalService.name,
            periodLabel: bill.periodLabel,
          },
          bill: { id: bill.id, dueDate: fromDbDate(bill.dueDate) },
        },
      });
      await recordAudit(tx, {
        actorId: userId,
        action: "PAYMENT_SUBMITTED",
        entityType: "PaymentTransaction",
        entityId: payment.id,
        metadata: {
          type: "SERVICE_BILL",
          billId: bill.id,
          amount: bill.amount,
          previousBillStatus: bill.status,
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
    if (savedPath) await removeFileSafe(savedPath);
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

async function approveRenewal(tx, adminId, payment) {
  // Urutan kunci: transaksi pembayaran (sudah dikunci pemanggil), lalu sewa.
  const [locked] =
    await tx.$queryRaw`SELECT id FROM leases WHERE id = ${payment.leaseId} FOR UPDATE`;
  const lease = locked
    ? await tx.lease.findUnique({ where: { id: payment.leaseId } })
    : null;
  if (!lease || lease.status !== "ACTIVE") {
    throw new AppError(
      409,
      "INVALID_STATUS_TRANSITION",
      "Sewa untuk perpanjangan ini sudah tidak aktif.",
    );
  }

  const previousEndDate = fromDbDate(lease.endDate);
  const accumulatedMonths = lease.accumulatedMonths + payment.durationMonths;
  // Tanggal akhir selalu dihitung ulang dari tanggal acuan (BR-02), bukan dari tanggal akhir lama.
  const newEndDate = calculateEndDate(
    fromDbDate(lease.anchorDate),
    accumulatedMonths,
  );

  await tx.leaseRenewal.create({
    data: {
      leaseId: lease.id,
      paymentTransactionId: payment.id,
      durationMonths: payment.durationMonths,
      previousEndDate: lease.endDate,
      newEndDate: toDbDate(newEndDate),
    },
  });
  await tx.lease.update({
    where: { id: lease.id },
    data: { accumulatedMonths, endDate: toDbDate(newEndDate) },
  });
  await recordAudit(tx, {
    actorId: adminId,
    action: "LEASE_RENEWED",
    entityType: "Lease",
    entityId: lease.id,
    metadata: {
      paymentId: payment.id,
      durationMonths: payment.durationMonths,
      previousEndDate,
      newEndDate,
      accumulatedMonths,
    },
  });
  return {
    leaseId: lease.id,
    period: { startDate: previousEndDate, endDate: newEndDate },
  };
}

async function approveServiceBill(tx, adminId, payment) {
  const [locked] =
    await tx.$queryRaw`SELECT id FROM service_bills WHERE id = ${payment.serviceBillId} FOR UPDATE`;
  const bill = locked
    ? await tx.serviceBill.findUnique({ where: { id: payment.serviceBillId } })
    : null;
  if (!bill || bill.status !== "PENDING_VERIFICATION") {
    throw new AppError(
      409,
      "INVALID_STATUS_TRANSITION",
      "Tagihan tidak dalam status menunggu verifikasi.",
    );
  }
  await tx.serviceBill.update({
    where: { id: bill.id },
    data: { status: "PAID" },
  });
  return { leaseId: payment.leaseId, period: null };
}

function approvalMessage(payment, period) {
  const code = payment.transactionCode;
  if (payment.type === "RENEWAL") {
    return `Pembayaran ${code} disetujui. Sewa Anda diperpanjang sampai ${period.endDate}.`;
  }
  if (payment.type === "SERVICE_BILL") {
    return `Pembayaran ${code} disetujui. Tagihan layanan Anda telah lunas.`;
  }
  return `Pembayaran ${code} disetujui. Sewa Anda aktif sampai ${period.endDate}.`;
}

const APPROVERS = {
  INITIAL_RENT: approveInitialRent,
  RENEWAL: approveRenewal,
  SERVICE_BILL: approveServiceBill,
};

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
        const approve = APPROVERS[payment.type];
        if (!approve) {
          throw new AppError(
            409,
            "INVALID_STATUS_TRANSITION",
            `Persetujuan transaksi ${payment.type} belum didukung.`,
          );
        }
        const { leaseId, period } = await approve(tx, adminId, payment);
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
          message: approvalMessage(payment, period),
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
