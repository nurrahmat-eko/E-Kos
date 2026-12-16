import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { isRedisReady, redis } from "../config/redis.js";

/**
 * Cache JSON di Redis dengan pola cache-aside. Redis tidak pernah menjadi sumber
 * kebenaran: jika Redis mati atau error, loader (query database) langsung dipakai.
 * Hanya data publik yang jarang berubah yang boleh di-cache (lihat CACHE_KEYS).
 */
const PREFIX = "ekos:cache:";
const log = logger.child({ component: "cache" });

export const CACHE_KEYS = {
  roomTypes: "catalog:room-types",
  discounts: "catalog:discounts",
  latestHouseRule: "catalog:house-rule:latest",
};

export async function getOrSet(key, loader, ttlSeconds = env.CACHE_TTL_SECONDS) {
  if (isRedisReady()) {
    try {
      const hit = await redis.get(PREFIX + key);
      if (hit !== null) return JSON.parse(hit);
    } catch (err) {
      log.warn({ err: err.message, key }, "Gagal membaca cache");
    }
  }
  const value = await loader();
  if (value !== undefined && value !== null && isRedisReady()) {
    redis
      .set(PREFIX + key, JSON.stringify(value), { EX: ttlSeconds })
      .catch((err) => log.warn({ err: err.message, key }, "Gagal menulis cache"));
  }
  return value;
}

/**
 * Menghapus key cache. Dipanggil SETELAH transaksi database berhasil. Jika Redis
 * sedang mati, data lama kedaluwarsa sendiri paling lama CACHE_TTL_SECONDS.
 */
export async function invalidate(...keys) {
  if (!isRedisReady() || keys.length === 0) return;
  try {
    await redis.del(keys.map((k) => PREFIX + k));
  } catch (err) {
    log.warn({ err: err.message, keys }, "Gagal menghapus cache");
  }
}

export const invalidateCatalog = () => invalidate(...Object.values(CACHE_KEYS));
