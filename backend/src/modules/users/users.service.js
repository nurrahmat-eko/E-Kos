import { randomInt } from "node:crypto";
import bcrypt from "bcrypt";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { recordAudit } from "../audit/audit.service.js";

const TEMP_PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const TEMP_PASSWORD_LENGTH = 12;

// Refund yang belum selesai menurut SRS-1.3: semua selain COMPLETED dan REJECTED.
const OPEN_REFUND_STATUSES = ["PENDING_REVIEW", "UNDER_REVIEW", "APPROVED"];

function generateTemporaryPassword() {
  let result = "";
  for (let i = 0; i < TEMP_PASSWORD_LENGTH; i++) {
    result += TEMP_PASSWORD_ALPHABET[randomInt(TEMP_PASSWORD_ALPHABET.length)];
  }
  return result;
}

function userNotFound() {
  return new AppError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
}

export async function listUsers({ status, role, search, page, limit }) {
  const where = {};
  if (status) where.status = status;
  if (role) where.role = role;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        mustChangePassword: true,
        createdAt: true,
        identityDocuments: {
          where: { isCurrent: true },
          orderBy: { version: "desc" },
          take: 1,
          select: { status: true },
        },
        leases: { where: { status: "ACTIVE" }, take: 1, select: { id: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const items = rows.map(({ identityDocuments, leases, ...user }) => ({
    ...user,
    identityStatus: identityDocuments[0]?.status ?? "NOT_UPLOADED",
    hasActiveLease: leases.length > 0,
  }));
  return { items, total };
}

export async function resetPassword(adminId, userId) {
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, env.BCRYPT_ROUNDS);

  await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!target) throw userNotFound();

    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: true,
        tokenVersion: { increment: 1 },
      },
    });
    await recordAudit(tx, {
      actorId: adminId,
      action: "USER_PASSWORD_RESET",
      entityType: "User",
      entityId: userId,
      metadata: { targetEmail: target.email },
    });
  });

  return { temporaryPassword };
}

async function findObligations(tx, userId) {
  const [activeLeases, pendingPayments, openRefunds] = await Promise.all([
    tx.lease.count({ where: { userId, status: "ACTIVE" } }),
    tx.paymentTransaction.count({
      where: { userId, status: "PENDING_VERIFICATION" },
    }),
    tx.refundRequest.count({
      where: { userId, status: { in: OPEN_REFUND_STATUSES } },
    }),
  ]);
  return [
    { code: "ACTIVE_LEASE", count: activeLeases },
    { code: "PENDING_PAYMENT", count: pendingPayments },
    { code: "OPEN_REFUND", count: openRefunds },
  ].filter((o) => o.count > 0);
}

export async function updateStatus(adminId, userId, nextStatus) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, status: true },
    });
    if (!target) throw userNotFound();

    if (target.status === nextStatus) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Akun sudah berstatus ${nextStatus}.`,
      );
    }

    const data = { status: nextStatus };
    if (nextStatus === "INACTIVE") {
      const obligations = await findObligations(tx, userId);
      if (obligations.length > 0) {
        throw new AppError(
          409,
          "ACCOUNT_HAS_OBLIGATIONS",
          "Akun tidak dapat dinonaktifkan karena masih memiliki sewa aktif, pembayaran menunggu verifikasi, atau refund yang belum selesai.",
          obligations,
        );
      }
      data.tokenVersion = { increment: 1 };
    }

    const updated = await tx.user.update({
      where: { id: userId },
      data,
      select: { id: true, status: true },
    });
    await recordAudit(tx, {
      actorId: adminId,
      action: "USER_STATUS_CHANGED",
      entityType: "User",
      entityId: userId,
      metadata: {
        targetEmail: target.email,
        from: target.status,
        to: nextStatus,
      },
    });
    return updated;
  });
}
