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

const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };
const ATTACHMENT_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG];

// Tabel transisi PRD 7.2: hanya maju satu langkah, tanpa reopen (BR-17).
const NEXT_STATUS = { SUBMITTED: "IN_PROGRESS", IN_PROGRESS: "RESOLVED" };

const STATUS_LABEL = {
  SUBMITTED: "Diajukan",
  IN_PROGRESS: "Diproses",
  RESOLVED: "Selesai",
};

function serializeNote(n) {
  return {
    id: n.id,
    authorId: n.authorId,
    note: n.note,
    isInternal: n.isInternal,
    createdAt: n.createdAt,
  };
}

function serializeComplaint(c) {
  return {
    id: c.id,
    leaseId: c.leaseId,
    title: c.title,
    description: c.description,
    status: c.status,
    attachmentUrl: toFileUrl(c.attachmentPath),
    createdAt: c.createdAt,
    resolvedAt: c.resolvedAt,
    notes: c.notes.map(serializeNote),
  };
}

export async function createComplaint(userId, activeLease, body, file) {
  let attachment = null;
  if (file) attachment = assertAllowedFile(file, ATTACHMENT_TYPES);

  let savedPath = null;
  try {
    return await prisma.$transaction(async (tx) => {
      if (file) {
        savedPath = await savePrivateFile(
          "complaints",
          file.buffer,
          attachment.ext,
        );
      }
      const complaint = await tx.complaint.create({
        data: {
          leaseId: activeLease.id,
          userId,
          title: body.title,
          description: body.description,
          attachmentPath: savedPath,
          status: "SUBMITTED",
        },
      });
      return {
        id: complaint.id,
        status: complaint.status,
        attachmentUrl: toFileUrl(savedPath),
      };
    }, TX_OPTIONS);
  } catch (err) {
    if (savedPath) await removeFileSafe(savedPath);
    throw err;
  }
}

export async function listMyComplaints(userId, { page, limit }) {
  const where = { userId };
  const [rows, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      include: {
        notes: { where: { isInternal: false }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.complaint.count({ where }),
  ]);
  return { items: rows.map(serializeComplaint), total };
}

export async function listAdminComplaints({ status, page, limit }) {
  const where = {};
  if (status) where.status = status;
  const [rows, total] = await Promise.all([
    prisma.complaint.findMany({
      where,
      include: {
        notes: { orderBy: { createdAt: "asc" } },
        user: { select: { id: true, name: true, email: true } },
        lease: { select: { id: true, room: { select: { roomNumber: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.complaint.count({ where }),
  ]);
  return {
    items: rows.map((c) => ({
      ...serializeComplaint(c),
      user: c.user,
      roomNumber: c.lease.room.roomNumber,
    })),
    total,
  };
}

export async function updateComplaint(adminId, id, { status, note, isInternal }) {
  return prisma.$transaction(async (tx) => {
    const [locked] =
      await tx.$queryRaw`SELECT id FROM complaints WHERE id = ${id} FOR UPDATE`;
    if (!locked) throw new AppError(404, "NOT_FOUND", "Pengaduan tidak ditemukan.");

    const complaint = await tx.complaint.findUnique({ where: { id } });

    const changesStatus = status !== undefined;
    if (changesStatus && NEXT_STATUS[complaint.status] !== status) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Status pengaduan tidak dapat diubah dari ${STATUS_LABEL[complaint.status]} ke ${STATUS_LABEL[status]}.`,
      );
    }

    if (note !== undefined) {
      await tx.complaintNote.create({
        data: {
          complaintId: id,
          authorId: adminId,
          note,
          isInternal: isInternal ?? false,
        },
      });
    }

    if (changesStatus) {
      await tx.complaint.update({
        where: { id },
        data: {
          status,
          resolvedAt: status === "RESOLVED" ? new Date() : undefined,
        },
      });
      await recordAudit(tx, {
        actorId: adminId,
        action: "COMPLAINT_STATUS_CHANGED",
        entityType: "Complaint",
        entityId: id,
        metadata: {
          userId: complaint.userId,
          from: complaint.status,
          to: status,
          noteAdded: note !== undefined,
          noteIsInternal: note !== undefined ? (isInternal ?? false) : undefined,
        },
      });
      await createNotification(tx, {
        userId: complaint.userId,
        type: "COMPLAINT_STATUS_CHANGED",
        title: "Status pengaduan diperbarui",
        message: `Pengaduan "${complaint.title}" kini berstatus ${STATUS_LABEL[status]}.`,
        referenceId: id,
      });
    }

    return { id, status: changesStatus ? status : complaint.status };
  }, TX_OPTIONS);
}
