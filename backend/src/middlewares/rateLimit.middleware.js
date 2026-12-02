import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const MINUTE = 60 * 1000;

function createLimiter({ windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(
        new AppError(
          429,
          "RATE_LIMITED",
          "Terlalu banyak permintaan, coba lagi nanti.",
        ),
      ),
  });
}

/** Global API: per menit per IP (SDD 3.2). */
export const apiLimiter = createLimiter({
  windowMs: MINUTE,
  limit: env.API_RATE_LIMIT_MAX,
});

/** Login dan register: per 15 menit per IP (SDD 3.2). */
export const authLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: env.AUTH_RATE_LIMIT_MAX,
});

/** Unggahan berkas: per 15 menit per IP. */
export const uploadLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: env.UPLOAD_RATE_LIMIT_MAX,
});
