// Helper integration test. Diimpor paling awal. Menolak berjalan jika DATABASE_URL bukan
// database uji, karena test membuat data dan menggeser waktu di DB.
import fs from "node:fs";
import path from "node:path";

// Konfigurasi seluruhnya dari .env.test (lewat dotenv-cli). helpers/env.js sengaja tidak
// dipakai: helper itu mengganti STORAGE_ROOT, padahal modul src yang diimpor langsung oleh
// berkas test bisa membaca env lebih dulu, sehingga lokasi berkas jadi tidak konsisten.
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL kosong. Salin .env.test.example menjadi .env.test, isi kredensial, lalu jalankan lewat \"npm run test:integration\".",
  );
}

process.env.API_RATE_LIMIT_MAX ??= "100000";
process.env.AUTH_RATE_LIMIT_MAX ??= "100000";
process.env.UPLOAD_RATE_LIMIT_MAX ??= "100000";
process.env.CRON_ENABLED = "false";

const dbName = new URL(process.env.DATABASE_URL).pathname.replace(/^\//, "");
if (!/test/i.test(dbName)) {
  throw new Error(
    `Integration test menolak berjalan: database "${dbName}" bukan database uji. Jalankan lewat "npm run test:integration" dengan .env.test.`,
  );
}

const { default: request } = await import("supertest");
const { default: jwt } = await import("jsonwebtoken");
const { default: bcrypt } = await import("bcrypt");
const { randomBytes } = await import("node:crypto");
const { default: app } = await import("../../src/app.js");
const { prisma } = await import("../../src/config/prisma.js");
const { env } = await import("../../src/config/env.js");
const { toDbDate, todayWIB } = await import("../../src/utils/date.util.js");

export { app, prisma, request };

export const uid = () => randomBytes(5).toString("hex");
export const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
]);

const PASSWORD_HASH = await bcrypt.hash("Password123!", 4);

export function tokenFor(user) {
  return jwt.sign({ sub: user.id, tv: user.tokenVersion }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "1h",
  });
}
export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

/** Membuat pengguna uji beserta token. */
export async function createUser({ role = "USER", name } = {}) {
  const id = uid();
  const user = await prisma.user.create({
    data: {
      name: name ?? `Uji ${role} ${id}`,
      email: `uji-${id}@test.local`,
      passwordHash: PASSWORD_HASH,
      role,
    },
  });
  return { user, token: tokenFor(user), headers: bearer(tokenFor(user)) };
}

export const createAdmin = () => createUser({ role: "ADMIN" });

/** Penyewa calon: identitas APPROVED dengan nomor identitas unik. */
export async function createApprovedUser() {
  const u = await createUser();
  await prisma.identityDocument.create({
    data: {
      userId: u.user.id,
      idNumber: String(Date.now()) + Math.floor(Math.random() * 1e6),
      filePath: `identities/${uid()}.pdf`,
      status: "APPROVED",
    },
  });
  return u;
}

/** Data dasar yang biasanya dari seed: peraturan kos dan diskon. */
export async function ensureBaseData() {
  if ((await prisma.houseRule.count()) === 0) {
    await prisma.houseRule.create({ data: { version: 1, content: "Aturan uji." } });
  }
  for (const durationMonths of [6, 12]) {
    await prisma.discount.upsert({
      where: { durationMonths },
      update: {},
      create: { durationMonths, discountPercent: 0 },
    });
  }
}

/** Kamar AVAILABLE baru dengan tipe dan harga sendiri. */
export async function createRoom({ monthlyPrice = 1_000_000 } = {}) {
  const id = uid();
  const roomType = await prisma.roomType.create({ data: { name: `Tipe ${id}` } });
  await prisma.rentalPrice.create({ data: { roomTypeId: roomType.id, monthlyPrice } });
  return prisma.room.create({
    data: { roomTypeId: roomType.id, roomNumber: `R-${id}` },
  });
}

export function submitInitialRent(token, roomId, extra = {}) {
  return request(app)
    .post("/api/v1/payments/initial-rent")
    .set(bearer(token))
    .field("roomId", roomId)
    .field("durationMonths", "1")
    .field("ruleAcknowledged", "true")
    .field("paymentMethod", "TRANSFER_BANK")
    .attach("proofFile", PNG, { filename: "bukti.png", contentType: "image/png", ...extra });
}

export function decidePayment(adminToken, paymentId, body = { status: "APPROVED" }) {
  return request(app)
    .patch(`/api/v1/admin/payments/${paymentId}/decision`)
    .set(bearer(adminToken))
    .send(body);
}

/** Alur lengkap sewa awal sampai disetujui. Mengembalikan { room, payment, leaseId }. */
export async function rentRoom(tenant, admin, room) {
  const submitted = await submitInitialRent(tenant.token, room.id);
  if (submitted.status !== 201) {
    throw new Error(`Sewa awal gagal: ${submitted.status} ${JSON.stringify(submitted.body)}`);
  }
  const decided = await decidePayment(admin.token, submitted.body.data.id);
  if (decided.status !== 200) {
    throw new Error(`Persetujuan gagal: ${decided.status} ${JSON.stringify(decided.body)}`);
  }
  return {
    room,
    paymentId: submitted.body.data.id,
    leaseId: decided.body.data.leaseId,
  };
}

export function submitRenewal(token, durationMonths = 1) {
  return request(app)
    .post("/api/v1/payments/renewal")
    .set(bearer(token))
    .field("durationMonths", String(durationMonths))
    .field("ruleAcknowledged", "true")
    .field("paymentMethod", "TRANSFER_BANK")
    .attach("proofFile", PNG, { filename: "bukti.png", contentType: "image/png" });
}

export function submitRefund(token, paymentTransactionId, extra = {}) {
  return request(app)
    .post("/api/v1/refunds")
    .set(bearer(token))
    .send({
      paymentTransactionId,
      reason: "Alasan refund uji coba",
      destinationType: "BANK",
      destinationNumber: "1234567890",
      destinationAccountName: "Penyewa Uji",
      ...extra,
    });
}

export function setRefundStatus(adminToken, refundId, body) {
  return request(app)
    .patch(`/api/v1/admin/refunds/${refundId}/status`)
    .set(bearer(adminToken))
    .send(body);
}

/** Jumlah berkas di storage/private/<category> pada STORAGE_ROOT uji. */
export function countPrivateFiles(category) {
  const dir = path.join(path.resolve(env.STORAGE_ROOT), "private", category);
  return fs.existsSync(dir) ? fs.readdirSync(dir).length : 0;
}

/** Tanggal kolom @db.Date: hari ini (WIB) digeser `days` hari. */
export const dbDay = (days) => {
  const d = toDbDate(todayWIB());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

export async function closeDb() {
  await prisma.$disconnect();
}