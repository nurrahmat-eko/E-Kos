import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { fromDbDate } from "../../utils/date.util.js";
import { toFileUrl } from "../../utils/file.util.js";

export const JWT_ALGORITHM = "HS256";

// Hash palsu agar login dengan email tak dikenal memakan waktu bcrypt yang sama.
let dummyHashPromise;
function getDummyHash() {
  dummyHashPromise ??= bcrypt.hash(
    "dummy-password-for-timing",
    env.BCRYPT_ROUNDS,
  );
  return dummyHashPromise;
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
}

export async function register({ name, email, password }) {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) throw emailTaken();

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
    });
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  } catch (err) {
    // Dua pendaftaran bersamaan dengan email sama: unique constraint yang menang.
    if (err?.code === "P2002") throw emailTaken();
    throw err;
  }
}

function emailTaken() {
  return new AppError(
    409,
    "EMAIL_TAKEN",
    "Email sudah terdaftar. Silakan masuk atau gunakan email lain.",
  );
}

/** Mengembalikan { user, isActiveTenant, token, expiresAt }. */
export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const hash = user ? user.passwordHash : await getDummyHash();
  const passwordMatches = await bcrypt.compare(password, hash);

  if (!user || !passwordMatches) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Email atau kata sandi tidak sesuai.",
    );
  }
  if (user.status !== "ACTIVE") {
    throw new AppError(
      403,
      "ACCOUNT_INACTIVE",
      "Akun Anda sedang dinonaktifkan. Silakan hubungi admin.",
    );
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role, tv: user.tokenVersion },
    env.JWT_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: env.JWT_EXPIRES_IN,
    },
  );
  const { exp } = jwt.decode(token);

  const activeLeases = await prisma.lease.count({
    where: { userId: user.id, status: "ACTIVE" },
  });

  return {
    user: toPublicUser(user),
    isActiveTenant: activeLeases > 0,
    token,
    expiresAt: new Date(exp * 1000),
  };
}

export async function changePassword(userId, newPassword) {
  const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, mustChangePassword: false },
  });
}

function serializeIdentity(doc) {
  if (!doc) return { status: "NOT_UPLOADED" };
  return {
    id: doc.id,
    status: doc.status,
    version: doc.version,
    reason: doc.reason,
    fixInstruction: doc.fixInstruction,
    fileUrl: toFileUrl(doc.filePath),
    verifiedAt: doc.verifiedAt,
    createdAt: doc.createdAt,
  };
}

function serializeLease(lease) {
  if (!lease) return null;
  return {
    id: lease.id,
    roomId: lease.roomId,
    roomNumber: lease.room.roomNumber,
    startDate: fromDbDate(lease.startDate),
    anchorDate: fromDbDate(lease.anchorDate),
    accumulatedMonths: lease.accumulatedMonths,
    endDate: fromDbDate(lease.endDate),
    status: lease.status,
    isManual: lease.isManual,
  };
}

export async function getMe(authUser) {
  const [user, identity, lease, unreadNotifications] = await Promise.all([
    prisma.user.findUnique({ where: { id: authUser.id } }),
    prisma.identityDocument.findFirst({
      where: { userId: authUser.id, isCurrent: true },
      orderBy: { version: "desc" },
    }),
    prisma.lease.findFirst({
      where: { userId: authUser.id, status: "ACTIVE" },
      include: { room: { select: { roomNumber: true } } },
    }),
    prisma.notification.count({
      where: { userId: authUser.id, isRead: false },
    }),
  ]);

  return {
    user: toPublicUser(user),
    identity: serializeIdentity(identity),
    activeLease: serializeLease(lease),
    unreadNotifications,
  };
}
