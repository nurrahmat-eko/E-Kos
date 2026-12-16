import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { isRedisReady, redis } from "../config/redis.js";
import { AppError } from "../utils/appError.js";
const MINUTE = 60 * 1000;
/**
 * Dengan REDIS_URL, hitungan disimpan di Redis sehingga bertahan saat restart dan
 * berlaku bersama untuk semua instance. Tanpa Redis, memakai memori proses.
 * Setiap limiter wajib punya store sendiri (prefix berbeda).
 */
function createStore(name) {
  if (!redis) return undefined;
  return new RedisStore({
    prefix: `ekos:rl:${name}:`,
    sendCommand: (...args) => redis.sendCommand(args),
  });
}
let storeErrorLogged = false;
function createLimiter({ name, windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    store: createStore(name),
    // Redis mati: request tetap dilayani tanpa rate limit daripada API ikut mati.
    passOnStoreError: true,
    logger: {
      warn: (err, msg) => logger.warn({ err }, msg ?? "express-rate-limit"),
      error: (err) => {
        // Redis belum/tidak tersambung sudah dicatat oleh config/redis.js. Skrip Lua
        // yang gagal dimuat saat start dimuat ulang otomatis di request berikutnya.
        if (!isRedisReady() || storeErrorLogged) return;
        storeErrorLogged = true;
        logger.warn(
          { err: err?.message ?? String(err) },
          "Store rate limit Redis gagal, request dilayani tanpa rate limit",
        );
        setTimeout(() => (storeErrorLogged = false), MINUTE).unref();
      },
    },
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
  name: "api",
  windowMs: MINUTE,
  limit: env.API_RATE_LIMIT_MAX,
});
/** Login dan register: per 15 menit per IP (SDD 3.2). */
export const authLimiter = createLimiter({
  name: "auth",
  windowMs: 15 * MINUTE,
  limit: env.AUTH_RATE_LIMIT_MAX,
});
/** Unggahan berkas: per 15 menit per IP. */
export const uploadLimiter = createLimiter({
  name: "upload",
  windowMs: 15 * MINUTE,
  limit: env.UPLOAD_RATE_LIMIT_MAX,
});
