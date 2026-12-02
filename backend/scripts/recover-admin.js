import { randomInt } from "node:crypto";
import { parseArgs } from "node:util";
import bcrypt from "bcrypt";
import { env } from "../src/config/env.js";
import { prisma } from "../src/config/prisma.js";

const ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const PASSWORD_LENGTH = 12;

function generateTemporaryPassword() {
  let result = "";
  for (let i = 0; i < PASSWORD_LENGTH; i++) {
    result += ALPHABET[randomInt(ALPHABET.length)];
  }
  return result;
}

async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" } } });
  const email = values.email?.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Pemakaian: npm run admin:recover -- --email admin@ekos.local",
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.role !== "ADMIN") {
    throw new Error("Akun Admin dengan email tersebut tidak ditemukan.");
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, env.BCRYPT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        mustChangePassword: true,
        status: "ACTIVE",
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: null,
        action: "ADMIN_PASSWORD_RECOVERED",
        entityType: "User",
        entityId: user.id,
        metadata: { email, source: "cli" },
      },
    }),
  ]);

  console.log(`Password sementara untuk ${email}: ${temporaryPassword}`);
  console.log(
    "Catat sekarang, password ini tidak ditampilkan lagi. Admin wajib menggantinya saat login.",
  );
}

try {
  await main();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
