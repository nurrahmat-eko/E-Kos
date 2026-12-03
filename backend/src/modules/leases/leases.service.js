import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { fromDbDate, toDbDate } from "../../utils/date.util.js";
import { toFileUrl } from "../../utils/file.util.js";
import { recordAudit } from "../audit/audit.service.js";
import { createNotification } from "../notifications/notifications.service.js";

const leaseInclude = {
  room: {
    select: {
      id: true,
      roomNumber: true,
      photos: true,
      roomType: { select: { id: true, name: true } },
    },
  },
  renewals: { orderBy: { createdAt: "asc" } },
};

function serializeLease(lease) {
  return {
    id: lease.id,
    userId: lease.userId,
    roomId: lease.roomId,
    room: lease.room && {
      id: lease.room.id,
      roomNumber: lease.room.roomNumber,
      roomType: lease.room.roomType,
      photos: lease.room.photos.map(toFileUrl),
    },
    startDate: fromDbDate(lease.startDate),
    anchorDate: fromDbDate(lease.anchorDate),
    accumulatedMonths: lease.accumulatedMonths,
    endDate: fromDbDate(lease.endDate),
    status: lease.status,
    isManual: lease.isManual,
    createdAt: lease.createdAt,
    renewals: (lease.renewals ?? []).map((r) => ({
      id: r.id,
      durationMonths: r.durationMonths,
      previousEndDate: fromDbDate(r.previousEndDate),
      newEndDate: fromDbDate(r.newEndDate),
      isRefunded: r.isRefunded,
      createdAt: r.createdAt,
    })),
  };
}

export async function getMyLeases(userId) {
  const leases = await prisma.lease.findMany({
    where: { userId },
    include: leaseInclude,
    orderBy: { createdAt: "desc" },
  });
  const active = leases.find((l) => l.status === "ACTIVE");
  return {
    active: active ? serializeLease(active) : null,
    history: leases.filter((l) => l.status !== "ACTIVE").map(serializeLease),
  };
}

export async function listLeases({ status, isManual, userId, page, limit }) {
  const where = {};
  if (status) where.status = status;
  if (isManual !== undefined) where.isManual = isManual;
  if (userId) where.userId = userId;
  const [rows, total] = await Promise.all([
    prisma.lease.findMany({
      where,
      include: {
        ...leaseInclude,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.lease.count({ where }),
  ]);
  return {
    items: rows.map((l) => ({ ...serializeLease(l), user: l.user })),
    total,
  };
}

function violatedConstraint(err) {
  if (err?.code !== "P2002") return null;
  const text = `${JSON.stringify(err.meta ?? {})} ${err.message ?? ""}`;
  return text.match(/uq_[a-z_]+/)?.[0] ?? null;
}

const alreadyTenant = () =>
  new AppError(
    409,
    "ALREADY_ACTIVE_TENANT",
    "Akun ini sudah memiliki sewa aktif.",
  );
const roomUnavailable = () =>
  new AppError(
    409,
    "ROOM_UNAVAILABLE",
    "Kamar tidak tersedia. Hanya kamar berstatus Tersedia yang dapat disewakan.",
  );

/** SRS-5.1 dan BR-07: sewa manual tanpa PaymentTransaction. */
export async function createManualLease(
  adminId,
  { userId, roomId, startDate, endDate },
) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { id: true, status: true, email: true },
        });
        if (!user)
          throw new AppError(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
        if (user.status !== "ACTIVE") {
          throw new AppError(
            409,
            "ACCOUNT_INACTIVE",
            "Akun pengguna sedang dinonaktifkan.",
          );
        }

        const identity = await tx.identityDocument.findFirst({
          where: { userId, isCurrent: true },
          orderBy: { version: "desc" },
        });
        if (identity?.status !== "APPROVED") {
          throw new AppError(
            403,
            "IDENTITY_NOT_APPROVED",
            "Identitas pengguna belum disetujui.",
          );
        }

        if ((await tx.lease.count({ where: { userId, status: "ACTIVE" } })) > 0)
          throw alreadyTenant();

        const sameNumberLeases = await tx.lease.count({
          where: {
            status: "ACTIVE",
            userId: { not: userId },
            user: {
              identityDocuments: {
                some: { isCurrent: true, idNumber: identity.idNumber },
              },
            },
          },
        });
        if (sameNumberLeases > 0) {
          throw new AppError(
            409,
            "IDENTITY_NUMBER_IN_USE",
            "Nomor identitas sedang dipakai pada sewa aktif lain, hubungi admin.",
          );
        }

        const [room] = await tx.$queryRaw`
        SELECT id, status::text AS status, room_number AS "roomNumber" FROM rooms WHERE id = ${roomId} FOR UPDATE`;
        if (!room)
          throw new AppError(404, "NOT_FOUND", "Kamar tidak ditemukan.");
        if (room.status !== "AVAILABLE") throw roomUnavailable();

        // BR-02: sewa manual memakai tanggal akhir sebagai tanggal acuan dan akumulasi 0.
        const lease = await tx.lease.create({
          data: {
            userId,
            roomId,
            startDate: toDbDate(startDate),
            anchorDate: toDbDate(endDate),
            accumulatedMonths: 0,
            endDate: toDbDate(endDate),
            status: "ACTIVE",
            isManual: true,
            createdBy: adminId,
          },
        });
        await tx.room.update({
          where: { id: roomId },
          data: { status: "OCCUPIED" },
        });
        await recordAudit(tx, {
          actorId: adminId,
          action: "LEASE_MANUAL_CREATED",
          entityType: "Lease",
          entityId: lease.id,
          metadata: {
            userId,
            roomId,
            roomNumber: room.roomNumber,
            startDate,
            endDate,
          },
        });
        await createNotification(tx, {
          userId,
          type: "LEASE_MANUAL_CREATED",
          title: "Sewa Anda telah dibuat",
          message: `Admin membuat sewa kamar ${room.roomNumber} untuk Anda sampai ${endDate}.`,
          referenceId: lease.id,
        });

        return {
          id: lease.id,
          status: lease.status,
          isManual: lease.isManual,
          startDate,
          anchorDate: endDate,
          accumulatedMonths: 0,
          endDate,
        };
      },
      { timeout: 15000, maxWait: 10000 },
    );
  } catch (err) {
    const constraint = violatedConstraint(err);
    if (constraint === "uq_leases_active_user") throw alreadyTenant();
    if (constraint === "uq_leases_active_room") throw roomUnavailable();
    throw err;
  }
}
