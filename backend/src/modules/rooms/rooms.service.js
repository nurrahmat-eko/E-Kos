import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import {
  assertAllowedFile,
  FILE_TYPES,
  removeFileSafe,
  savePublicRoomPhoto,
  toFileUrl,
} from "../../utils/file.util.js";
import { buildPriceSimulation } from "../../utils/pricing.util.js";
import { recordAudit } from "../audit/audit.service.js";

const PHOTO_TYPES = [FILE_TYPES.JPEG, FILE_TYPES.PNG];

const notFound = (what) =>
  new AppError(404, "NOT_FOUND", `${what} tidak ditemukan.`);

// ---------- Serialisasi ----------

const toNumber = (decimal) => (decimal == null ? null : Number(decimal));

function serializeDiscounts(discounts) {
  return discounts
    .map((d) => ({
      durationMonths: d.durationMonths,
      discountPercent: toNumber(d.discountPercent),
    }))
    .sort((a, b) => a.durationMonths - b.durationMonths);
}

function serializeRoomType(roomType) {
  return {
    id: roomType.id,
    name: roomType.name,
    description: roomType.description,
    facilities: roomType.facilities,
  };
}

function serializePublicRoom(room, discounts) {
  return {
    id: room.id,
    roomNumber: room.roomNumber,
    status: room.status,
    photos: room.photos.map(toFileUrl),
    roomType: serializeRoomType(room.roomType),
    monthlyPrice: room.roomType.rentalPrice?.monthlyPrice ?? null,
    discounts: serializeDiscounts(discounts),
  };
}

function serializeAdminRoom(room) {
  return {
    id: room.id,
    roomTypeId: room.roomTypeId,
    roomNumber: room.roomNumber,
    status: room.status,
    photos: room.photos.map(toFileUrl),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
  };
}

const publicRoomInclude = { roomType: { include: { rentalPrice: true } } };

// ---------- Publik ----------

export async function listPublicRooms({ status, roomTypeId, page, limit }) {
  const where = {};
  if (status) where.status = status;
  if (roomTypeId) where.roomTypeId = roomTypeId;

  const [rooms, total, discounts] = await Promise.all([
    prisma.room.findMany({
      where,
      include: publicRoomInclude,
      orderBy: { roomNumber: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.room.count({ where }),
    prisma.discount.findMany(),
  ]);
  return { items: rooms.map((r) => serializePublicRoom(r, discounts)), total };
}

export async function getPublicRoom(id) {
  const [room, discounts] = await Promise.all([
    prisma.room.findUnique({ where: { id }, include: publicRoomInclude }),
    prisma.discount.findMany(),
  ]);
  if (!room) throw notFound("Kamar");

  const data = serializePublicRoom(room, discounts);
  data.priceSimulation = buildPriceSimulation(
    data.monthlyPrice,
    data.discounts,
  );
  return data;
}

export async function getLatestHouseRule() {
  const rule = await prisma.houseRule.findFirst({
    orderBy: { version: "desc" },
    select: { id: true, version: true, content: true, createdAt: true },
  });
  if (!rule) throw notFound("Peraturan kos");
  return rule;
}

// ---------- Tipe kamar ----------

export async function listRoomTypes({ page, limit }) {
  const [rows, total] = await Promise.all([
    prisma.roomType.findMany({
      include: { rentalPrice: true, _count: { select: { rooms: true } } },
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.roomType.count(),
  ]);
  const items = rows.map((t) => ({
    ...serializeRoomType(t),
    rentalPrice: t.rentalPrice
      ? {
          monthlyPrice: t.rentalPrice.monthlyPrice,
          updatedAt: t.rentalPrice.updatedAt,
        }
      : null,
    roomCount: t._count.rooms,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  }));
  return { items, total };
}

export async function createRoomType(data) {
  const created = await prisma.roomType.create({ data });
  return serializeRoomType(created);
}

export async function updateRoomType(id, data) {
  const existing = await prisma.roomType.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw notFound("Tipe kamar");
  const updated = await prisma.roomType.update({ where: { id }, data });
  return serializeRoomType(updated);
}

// ---------- Kamar ----------

/** Validasi magic bytes semua foto lalu simpan. Mengembalikan path relatif. */
async function storePhotos(files = []) {
  const detected = files.map((file) => assertAllowedFile(file, PHOTO_TYPES));
  const saved = [];
  try {
    for (let i = 0; i < files.length; i++) {
      saved.push(await savePublicRoomPhoto(files[i].buffer, detected[i].ext));
    }
  } catch (err) {
    await Promise.all(saved.map(removeFileSafe));
    throw err;
  }
  return saved;
}

async function assertRoomTypeExists(tx, roomTypeId) {
  const type = await tx.roomType.findUnique({
    where: { id: roomTypeId },
    select: { id: true },
  });
  if (!type) throw notFound("Tipe kamar");
}

export async function createRoom(adminId, { roomTypeId, roomNumber }, files) {
  const photos = await storePhotos(files);
  try {
    const room = await prisma.$transaction(async (tx) => {
      await assertRoomTypeExists(tx, roomTypeId);
      const created = await tx.room.create({
        data: { roomTypeId, roomNumber, photos },
      });
      await recordAudit(tx, {
        actorId: adminId,
        action: "ROOM_CREATED",
        entityType: "Room",
        entityId: created.id,
        metadata: { roomNumber, roomTypeId, photoCount: photos.length },
      });
      return created;
    });
    return serializeAdminRoom(room);
  } catch (err) {
    await Promise.all(photos.map(removeFileSafe));
    throw err;
  }
}

export async function updateRoom(adminId, id, changes, files) {
  const replacePhotos = Array.isArray(files) && files.length > 0;
  const hasChanges = Object.values(changes).some((v) => v !== undefined);
  if (!hasChanges && !replacePhotos) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Minimal satu field harus diubah.",
    );
  }

  const newPhotos = replacePhotos ? await storePhotos(files) : [];
  let oldPhotos = [];
  let room;
  try {
    room = await prisma.$transaction(async (tx) => {
      // Kunci baris kamar agar tidak bentrok dengan penguncian pembayaran (Tahap 8).
      const [locked] = await tx.$queryRaw`
        SELECT id, status::text AS status FROM rooms WHERE id = ${id} FOR UPDATE`;
      if (!locked) throw notFound("Kamar");

      const current = await tx.room.findUnique({ where: { id } });
      const data = {};
      const audits = [];

      if (changes.status !== undefined && changes.status !== current.status) {
        if (current.status === "LOCKED") {
          throw new AppError(
            409,
            "ROOM_STATUS_LOCKED",
            "Kamar sedang terkunci oleh pembayaran yang menunggu verifikasi.",
          );
        }
        const activeLeases = await tx.lease.count({
          where: { roomId: id, status: "ACTIVE" },
        });
        if (activeLeases > 0) {
          throw new AppError(
            409,
            "ROOM_STATUS_LOCKED",
            "Status kamar dengan sewa aktif tidak dapat diubah manual.",
          );
        }
        data.status = changes.status;
        audits.push({
          action: "ROOM_STATUS_CHANGED",
          metadata: {
            roomNumber: current.roomNumber,
            from: current.status,
            to: changes.status,
          },
        });
      }

      const details = {};
      if (
        changes.roomNumber !== undefined &&
        changes.roomNumber !== current.roomNumber
      ) {
        data.roomNumber = changes.roomNumber;
        details.roomNumber = {
          from: current.roomNumber,
          to: changes.roomNumber,
        };
      }
      if (
        changes.roomTypeId !== undefined &&
        changes.roomTypeId !== current.roomTypeId
      ) {
        await assertRoomTypeExists(tx, changes.roomTypeId);
        data.roomTypeId = changes.roomTypeId;
        details.roomTypeId = {
          from: current.roomTypeId,
          to: changes.roomTypeId,
        };
      }
      if (replacePhotos) {
        data.photos = newPhotos;
        details.photoCount = {
          from: current.photos.length,
          to: newPhotos.length,
        };
      }
      if (Object.keys(details).length > 0) {
        audits.push({ action: "ROOM_UPDATED", metadata: details });
      }

      if (Object.keys(data).length === 0) return current;

      const updated = await tx.room.update({ where: { id }, data });
      for (const audit of audits) {
        await recordAudit(tx, {
          actorId: adminId,
          entityType: "Room",
          entityId: id,
          ...audit,
        });
      }
      if (replacePhotos) oldPhotos = current.photos;
      return updated;
    });
  } catch (err) {
    await Promise.all(newPhotos.map(removeFileSafe));
    throw err;
  }

  // Berkas lama dihapus hanya setelah commit berhasil.
  await Promise.all(oldPhotos.map(removeFileSafe));
  return serializeAdminRoom(room);
}

// ---------- Harga, diskon, peraturan ----------

export async function setPricing(adminId, roomTypeId, monthlyPrice) {
  return prisma.$transaction(async (tx) => {
    await assertRoomTypeExists(tx, roomTypeId);
    const previous = await tx.rentalPrice.findUnique({ where: { roomTypeId } });
    const saved = await tx.rentalPrice.upsert({
      where: { roomTypeId },
      create: { roomTypeId, monthlyPrice },
      update: { monthlyPrice },
    });
    if (previous?.monthlyPrice !== monthlyPrice) {
      await recordAudit(tx, {
        actorId: adminId,
        action: "PRICE_UPDATED",
        entityType: "RentalPrice",
        entityId: saved.id,
        metadata: {
          roomTypeId,
          from: previous?.monthlyPrice ?? null,
          to: monthlyPrice,
        },
      });
    }
    return { roomTypeId, monthlyPrice: saved.monthlyPrice };
  });
}

export async function setDiscounts(adminId, discounts) {
  return prisma.$transaction(async (tx) => {
    for (const { durationMonths, discountPercent } of discounts) {
      const previous = await tx.discount.findUnique({
        where: { durationMonths },
      });
      const saved = await tx.discount.upsert({
        where: { durationMonths },
        create: { durationMonths, discountPercent },
        update: { discountPercent },
      });
      const from = toNumber(previous?.discountPercent);
      if (from !== discountPercent) {
        await recordAudit(tx, {
          actorId: adminId,
          action: "DISCOUNT_UPDATED",
          entityType: "Discount",
          entityId: saved.id,
          metadata: { durationMonths, from, to: discountPercent },
        });
      }
    }
    return serializeDiscounts(await tx.discount.findMany());
  });
}

export async function publishHouseRule(adminId, content) {
  return prisma.$transaction(async (tx) => {
    const latest = await tx.houseRule.aggregate({ _max: { version: true } });
    const version = (latest._max.version ?? 0) + 1;
    // Penerbitan bersamaan bentrok di unique `version` (P2002 -> 409 DUPLICATE_ENTRY).
    const rule = await tx.houseRule.create({ data: { version, content } });
    await recordAudit(tx, {
      actorId: adminId,
      action: "HOUSE_RULE_PUBLISHED",
      entityType: "HouseRule",
      entityId: rule.id,
      metadata: { version },
    });
    return { id: rule.id, version: rule.version };
  });
}
