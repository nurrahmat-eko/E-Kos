import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { fromDbDate, toDbDate } from "../../utils/date.util.js";
import { recordAudit } from "../audit/audit.service.js";
import { createNotification } from "../notifications/notifications.service.js";

const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

// ---------- Layanan tambahan ----------

function serializeService(s) {
  return {
    id: s.id,
    name: s.name,
    defaultPrice: s.defaultPrice,
    billingCycle: s.billingCycle,
    isMandatory: s.isMandatory,
    isActive: s.isActive,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export async function listServices({ isActive, page, limit }) {
  const where = isActive === undefined ? {} : { isActive };
  const [rows, total] = await Promise.all([
    prisma.additionalService.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.additionalService.count({ where }),
  ]);
  return { items: rows.map(serializeService), total };
}

export async function createService(data) {
  return serializeService(await prisma.additionalService.create({ data }));
}

export async function updateService(id, data) {
  const existing = await prisma.additionalService.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing)
    throw new AppError(404, "NOT_FOUND", "Layanan tidak ditemukan.");
  return serializeService(
    await prisma.additionalService.update({ where: { id }, data }),
  );
}

// ---------- Tagihan ----------

function serializeBill(bill) {
  return {
    id: bill.id,
    leaseId: bill.leaseId,
    userId: bill.userId,
    service: bill.additionalService
      ? { id: bill.additionalService.id, name: bill.additionalService.name }
      : null,
    periodLabel: bill.periodLabel,
    amount: bill.amount,
    dueDate: fromDbDate(bill.dueDate),
    status: bill.status,
    cancelReason: bill.cancelReason,
    createdAt: bill.createdAt,
    updatedAt: bill.updatedAt,
  };
}

const billInclude = { additionalService: { select: { id: true, name: true } } };

/** SRS-8.1: tagihan hanya untuk penyewa dengan sewa ACTIVE. */
export async function createBill(
  adminId,
  { userId, additionalServiceId, periodLabel, amount, dueDate },
) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user)
      throw new AppError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");

    const service = await tx.additionalService.findUnique({
      where: { id: additionalServiceId },
    });
    if (!service)
      throw new AppError(404, "NOT_FOUND", "Layanan tidak ditemukan.");
    if (!service.isActive) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Layanan tidak aktif dan tidak dapat ditagihkan.",
        [{ path: "additionalServiceId", message: "Layanan tidak aktif." }],
      );
    }

    const lease = await tx.lease.findFirst({
      where: { userId, status: "ACTIVE" },
    });
    if (!lease) {
      throw new AppError(
        409,
        "USER_NOT_ACTIVE_TENANT",
        "Pengguna ini tidak memiliki sewa aktif, sehingga tidak dapat ditagih.",
      );
    }

    const bill = await tx.serviceBill.create({
      data: {
        leaseId: lease.id,
        userId,
        additionalServiceId,
        periodLabel,
        amount,
        dueDate: toDbDate(dueDate),
        status: "UNPAID",
      },
    });
    await recordAudit(tx, {
      actorId: adminId,
      action: "BILL_CREATED",
      entityType: "ServiceBill",
      entityId: bill.id,
      metadata: {
        userId,
        leaseId: lease.id,
        service: service.name,
        periodLabel,
        amount,
        dueDate,
      },
    });
    await createNotification(tx, {
      userId,
      type: "BILL_CREATED",
      title: "Tagihan baru",
      message: `Tagihan ${service.name} (${periodLabel}) sebesar Rp ${amount.toLocaleString("id-ID")}, jatuh tempo ${dueDate}.`,
      referenceId: bill.id,
    });
    return { id: bill.id, status: bill.status, leaseId: lease.id };
  }, TX_OPTIONS);
}

export async function listAdminBills({ status, userId, page, limit }) {
  const where = {};
  if (status) where.status = status;
  if (userId) where.userId = userId;
  const [rows, total] = await Promise.all([
    prisma.serviceBill.findMany({
      where,
      include: {
        ...billInclude,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.serviceBill.count({ where }),
  ]);
  return {
    items: rows.map((b) => ({ ...serializeBill(b), user: b.user })),
    total,
  };
}

export async function cancelBill(adminId, id, cancelReason) {
  return prisma.$transaction(async (tx) => {
    const [locked] =
      await tx.$queryRaw`SELECT id FROM service_bills WHERE id = ${id} FOR UPDATE`;
    if (!locked)
      throw new AppError(404, "NOT_FOUND", "Tagihan tidak ditemukan.");
    const bill = await tx.serviceBill.findUnique({
      where: { id },
      include: billInclude,
    });

    // PENDING_VERIFICATION diblokir agar tidak ada pembayaran menggantung (SRS-8.2).
    if (!["UNPAID", "OVERDUE"].includes(bill.status)) {
      throw new AppError(
        409,
        "BILL_NOT_CANCELLABLE",
        "Tagihan hanya dapat dibatalkan saat berstatus Belum Dibayar atau Terlambat.",
      );
    }
    await tx.serviceBill.update({
      where: { id },
      data: { status: "CANCELLED", cancelReason },
    });
    await recordAudit(tx, {
      actorId: adminId,
      action: "BILL_CANCELLED",
      entityType: "ServiceBill",
      entityId: id,
      metadata: {
        userId: bill.userId,
        from: bill.status,
        cancelReason,
        amount: bill.amount,
      },
    });
    await createNotification(tx, {
      userId: bill.userId,
      type: "BILL_CANCELLED",
      title: "Tagihan dibatalkan",
      message: `Tagihan ${bill.additionalService.name} (${bill.periodLabel}) dibatalkan: ${cancelReason}`,
      referenceId: id,
    });
    return { id, status: "CANCELLED" };
  }, TX_OPTIONS);
}

export async function listMyBills(userId, { status, page, limit }) {
  const where = { userId };
  if (status) where.status = status;
  const [rows, total] = await Promise.all([
    prisma.serviceBill.findMany({
      where,
      include: billInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.serviceBill.count({ where }),
  ]);

  // Pembayaran yang menunggu verifikasi, agar frontend bisa menawarkan pembatalan mandiri.
  const pendingIds = rows
    .filter((b) => b.status === "PENDING_VERIFICATION")
    .map((b) => b.id);
  const pending = pendingIds.length
    ? await prisma.paymentTransaction.findMany({
        where: {
          serviceBillId: { in: pendingIds },
          status: "PENDING_VERIFICATION",
        },
        select: { id: true, serviceBillId: true },
      })
    : [];
  const items = rows.map((b) => ({
    ...serializeBill(b),
    pendingPaymentId: pending.find((p) => p.serviceBillId === b.id)?.id ?? null,
  }));
  return { items, total };
}
