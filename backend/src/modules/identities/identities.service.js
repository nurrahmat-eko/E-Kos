import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import {
  assertAllowedFile,
  FILE_TYPES,
  removeFileSafe,
  savePrivateFile,
  toFileUrl,
} from "../../utils/file.util.js";
import { recordAudit } from "../audit/audit.service.js";
import { createNotification } from "../notifications/notifications.service.js";

const DOCUMENT_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG, FILE_TYPES.PDF];

// Tabel transisi Identitas PRD 7.2 untuk pelaku Admin.
const ADMIN_TRANSITIONS = {
  PENDING_VERIFICATION: ["APPROVED", "NEEDS_REVISION", "REJECTED_FINAL"],
  APPROVED: ["NEEDS_REVISION"],
};

const DECISION_MESSAGES = {
  APPROVED: {
    title: "Identitas disetujui",
    message:
      "Identitas Anda telah disetujui. Anda dapat melanjutkan penyewaan kamar.",
  },
  NEEDS_REVISION: {
    title: "Identitas perlu diperbaiki",
    message:
      "Identitas Anda perlu diperbaiki. Lihat alasan dan instruksi, lalu unggah ulang.",
  },
  REJECTED_FINAL: {
    title: "Identitas ditolak",
    message:
      "Identitas Anda ditolak. Lihat alasan penolakan pada halaman identitas.",
  },
};

function serializeDocument(doc) {
  return {
    id: doc.id,
    version: doc.version,
    status: doc.status,
    isCurrent: doc.isCurrent,
    idNumber: doc.idNumber,
    reason: doc.reason,
    fixInstruction: doc.fixInstruction,
    fileUrl: toFileUrl(doc.filePath),
    verifiedAt: doc.verifiedAt,
    createdAt: doc.createdAt,
  };
}

// ---------- Pengguna ----------

export async function uploadIdentity(
  userId,
  { fullName, phoneNumber, idNumber },
  file,
) {
  const { ext } = assertAllowedFile(file, DOCUMENT_TYPES);
  const filePath = await savePrivateFile("identities", file.buffer, ext);

  try {
    const doc = await prisma.$transaction(async (tx) => {
      // Kunci baris pengguna agar dua unggahan bersamaan tidak menghasilkan dua dokumen terkini.
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

      const current = await tx.identityDocument.findFirst({
        where: { userId, isCurrent: true },
        orderBy: { version: "desc" },
      });
      if (current && current.status !== "NEEDS_REVISION") {
        throw new AppError(
          409,
          "IDENTITY_UPLOAD_NOT_ALLOWED",
          "Identitas hanya dapat diunggah saat belum ada dokumen atau berstatus Perlu Perbaikan.",
        );
      }

      const latest = await tx.identityDocument.aggregate({
        where: { userId },
        _max: { version: true },
      });

      await tx.tenantProfile.upsert({
        where: { userId },
        create: { userId, fullName, phoneNumber },
        update: { fullName, phoneNumber },
      });
      await tx.identityDocument.updateMany({
        where: { userId, isCurrent: true },
        data: { isCurrent: false },
      });
      return tx.identityDocument.create({
        data: {
          userId,
          idNumber,
          filePath,
          status: "PENDING_VERIFICATION",
          version: (latest._max.version ?? 0) + 1,
          isCurrent: true,
        },
      });
    });
    return {
      id: doc.id,
      status: doc.status,
      version: doc.version,
      fileUrl: toFileUrl(doc.filePath),
    };
  } catch (err) {
    await removeFileSafe(filePath);
    throw err;
  }
}

export async function getMyIdentity(userId) {
  const docs = await prisma.identityDocument.findMany({
    where: { userId },
    orderBy: { version: "desc" },
  });
  const current = docs.find((d) => d.isCurrent) ?? null;
  return {
    current: current ? serializeDocument(current) : null,
    status: current?.status ?? "NOT_UPLOADED",
    history: docs.map(serializeDocument),
  };
}

// ---------- Admin ----------

export async function listIdentities({ status, page, limit }) {
  const where = { isCurrent: true, status };
  const [docs, total] = await Promise.all([
    prisma.identityDocument.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            tenantProfile: { select: { fullName: true, phoneNumber: true } },
          },
        },
      },
    }),
    prisma.identityDocument.count({ where }),
  ]);

  // Satu query untuk semua dokumen akun lain yang memakai nomor identitas yang sama.
  const idNumbers = [...new Set(docs.map((d) => d.idNumber))];
  const sameNumberDocs = idNumbers.length
    ? await prisma.identityDocument.findMany({
        where: { idNumber: { in: idNumbers } },
        select: {
          userId: true,
          idNumber: true,
          status: true,
          isCurrent: true,
          user: {
            select: {
              status: true,
              leases: {
                where: { status: "ACTIVE" },
                take: 1,
                select: { id: true },
              },
            },
          },
        },
      })
    : [];

  const items = docs.map((doc) => {
    const others = sameNumberDocs.filter(
      (o) => o.idNumber === doc.idNumber && o.userId !== doc.userId,
    );
    return {
      id: doc.id,
      user: {
        id: doc.user.id,
        name: doc.user.name,
        email: doc.user.email,
        fullName: doc.user.tenantProfile?.fullName ?? null,
        phoneNumber: doc.user.tenantProfile?.phoneNumber ?? null,
      },
      idNumber: doc.idNumber,
      status: doc.status,
      version: doc.version,
      reason: doc.reason,
      fixInstruction: doc.fixInstruction,
      fileUrl: toFileUrl(doc.filePath),
      createdAt: doc.createdAt,
      // SRS-3.2 (1): dipakai pada sewa ACTIVE milik akun lain.
      isIdNumberInActiveLease: others.some(
        (o) => o.isCurrent && o.user.leases.length > 0,
      ),
      // SRS-3.2 (2): pernah tercatat pada akun lain yang Ditolak Final atau Nonaktif.
      isIdNumberFromRiskyAccount: others.some(
        (o) => o.status === "REJECTED_FINAL" || o.user.status === "INACTIVE",
      ),
    };
  });
  return { items, total };
}

export async function decideIdentity(
  adminId,
  id,
  { status: nextStatus, reason, fixInstruction },
) {
  return prisma.$transaction(async (tx) => {
    const doc = await tx.identityDocument.findUnique({ where: { id } });
    if (!doc)
      throw new AppError(
        404,
        "NOT_FOUND",
        "Dokumen identitas tidak ditemukan.",
      );

    if (!doc.isCurrent) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        "Hanya dokumen identitas terkini yang dapat diputuskan.",
      );
    }
    if (!ADMIN_TRANSITIONS[doc.status]?.includes(nextStatus)) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Status identitas tidak dapat diubah dari ${doc.status} ke ${nextStatus}.`,
      );
    }

    // Penjaga keputusan bersamaan: hanya berhasil jika status belum berubah sejak dibaca.
    const { count } = await tx.identityDocument.updateMany({
      where: { id, isCurrent: true, status: doc.status },
      data: {
        status: nextStatus,
        reason: reason ?? null,
        fixInstruction:
          nextStatus === "NEEDS_REVISION" ? (fixInstruction ?? null) : null,
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
    });
    if (count === 0) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        "Status identitas sudah berubah. Muat ulang data.",
      );
    }

    await recordAudit(tx, {
      actorId: adminId,
      action: "IDENTITY_DECIDED",
      entityType: "IdentityDocument",
      entityId: id,
      metadata: {
        userId: doc.userId,
        version: doc.version,
        from: doc.status,
        to: nextStatus,
        reason: reason ?? null,
      },
    });
    await createNotification(tx, {
      userId: doc.userId,
      type: "IDENTITY_DECIDED",
      ...DECISION_MESSAGES[nextStatus],
      referenceId: id,
    });

    return { id, status: nextStatus };
  });
}
