import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";

const COOKIE_NAME = "ekos_token";
const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

// Endpoint yang tetap boleh diakses saat mustChangePassword = true (SDD 3.2).
const ALLOWED_WHEN_PASSWORD_CHANGE_REQUIRED = new Set([
  "/api/v1/auth/change-password",
  "/api/v1/auth/logout",
]);

const unauthenticated = () =>
  new AppError(
    401,
    "UNAUTHENTICATED",
    "Sesi tidak valid atau telah berakhir. Silakan masuk kembali.",
  );

/**
 * Header Authorization diutamakan (Keputusan 3.2). Jika header ada, hanya header
 * yang dipakai dan cookie diabaikan. Tanpa header, token dibaca dari cookie.
 */
function extractToken(req) {
  const header = req.get("authorization");
  if (header !== undefined) {
    const match = BEARER_PATTERN.exec(header.trim());
    return match ? match[1] : null;
  }
  return req.cookies?.[COOKIE_NAME] ?? null;
}

export async function authenticate(req, res, next) {
  const token = extractToken(req);
  if (!token) throw unauthenticated();

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw unauthenticated();
  }
  if (typeof payload.sub !== "string" || !Number.isInteger(payload.tv)) {
    throw unauthenticated();
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      mustChangePassword: true,
      tokenVersion: true,
    },
  });
  if (!user) throw unauthenticated();

  // Status diperiksa lebih dulu: akun nonaktif yang tokenVersion-nya sudah naik
  // tetap menerima ACCOUNT_INACTIVE, bukan UNAUTHENTICATED.
  if (user.status !== "ACTIVE") {
    throw new AppError(
      403,
      "ACCOUNT_INACTIVE",
      "Akun Anda sedang dinonaktifkan. Silakan hubungi admin.",
    );
  }
  if (user.tokenVersion !== payload.tv) throw unauthenticated();

  req.user = user;
  next();
}

export function enforcePasswordChanged(req, res, next) {
  if (!req.user?.mustChangePassword) return next();
  const pathname = req.originalUrl.split("?")[0].replace(/\/+$/, "");
  if (ALLOWED_WHEN_PASSWORD_CHANGE_REQUIRED.has(pathname)) return next();
  throw new AppError(
    403,
    "PASSWORD_CHANGE_REQUIRED",
    "Anda harus mengganti password sementara sebelum melanjutkan.",
  );
}
