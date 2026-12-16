import bcrypt from "bcrypt";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";
import { closeRedis, waitForRedis } from "../src/config/redis.js";
import { invalidateCatalog } from "../src/utils/cache.util.js";

const HOUSE_RULE_V1 = [
  "Peraturan Kos E-Kos (versi 1)",
  "1. Penghuni wajib menjaga kebersihan dan ketertiban kamar serta area bersama.",
  "2. Dilarang membawa tamu menginap tanpa izin pengelola.",
  "3. Jam tenang berlaku pukul 22.00 sampai 06.00 WIB.",
  "4. Dilarang merokok di dalam kamar dan membawa barang berbahaya.",
  "5. Kerusakan fasilitas akibat kelalaian penghuni menjadi tanggung jawab penghuni.",
].join("\n");

async function seedAdmin() {
  const email = env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD wajib diisi di .env untuk membuat Admin pertama.",
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin dilewati, email sudah ada: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  await prisma.user.create({
    data: { name: "Admin", email, passwordHash, role: "ADMIN" },
  });
  console.log(`Admin dibuat: ${email}`);
}

async function seedHouseRule() {
  if ((await prisma.houseRule.count()) > 0) {
    console.log("HouseRule dilewati, sudah ada.");
    return;
  }
  await prisma.houseRule.create({
    data: { version: 1, content: HOUSE_RULE_V1 },
  });
  console.log("HouseRule versi 1 dibuat.");
}

async function seedDiscounts() {
  for (const durationMonths of [6, 12]) {
    const existing = await prisma.discount.findUnique({
      where: { durationMonths },
    });
    if (existing) {
      console.log(`Discount ${durationMonths} bulan dilewati, sudah ada.`);
      continue;
    }
    await prisma.discount.create({
      data: { durationMonths, discountPercent: 0 },
    });
    console.log(`Discount ${durationMonths} bulan dibuat (0%).`);
  }
}

try {
  await seedAdmin();
  await seedHouseRule();
  await seedDiscounts();
  // Seed biasanya dijalankan setelah reset database; cache katalog lama harus dibuang.
  if (await waitForRedis()) {
    await invalidateCatalog();
    console.log("Cache katalog Redis dikosongkan.");
  }
} catch (err) {
  console.error(`Seed gagal: ${err.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  await closeRedis();
}
