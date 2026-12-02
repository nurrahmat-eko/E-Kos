import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "ADMIN") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda tidak memiliki akses ke sumber daya ini.",
    );
  }
  next();
}

/** Memastikan pemanggil punya sewa ACTIVE dan menempelkannya di req.activeLease. */
export async function requireActiveTenant(req, res, next) {
  const lease = await prisma.lease.findFirst({
    where: { userId: req.user.id, status: "ACTIVE" },
    include: { room: true },
  });
  if (!lease) {
    throw new AppError(
      403,
      "NOT_ACTIVE_TENANT",
      "Fitur ini hanya untuk penyewa dengan sewa aktif.",
    );
  }
  req.activeLease = lease;
  next();
}

/** Memastikan dokumen identitas terbaru pemanggil berstatus APPROVED. */
export async function requireApprovedIdentity(req, res, next) {
  const latest = await prisma.identityDocument.findFirst({
    where: { userId: req.user.id },
    orderBy: { version: "desc" },
    select: { status: true },
  });
  if (latest?.status !== "APPROVED") {
    throw new AppError(
      403,
      "IDENTITY_NOT_APPROVED",
      "Identitas Anda belum disetujui. Lengkapi dan tunggu verifikasi admin.",
    );
  }
  next();
}
