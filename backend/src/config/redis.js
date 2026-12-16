import { createClient } from "redis";
import { env } from "./env.js";
import { logger } from "./logger.js";

/**
 * Klien Redis opsional untuk cache katalog dan penyimpanan rate limit.
 * - REDIS_URL kosong: `redis` bernilai null, semua fitur jatuh ke database / memori.
 * - Redis mati: perintah langsung gagal (tanpa antrean offline) sehingga request tidak
 *   menunggu, lalu pemanggil memakai jalur cadangan. Klien terus mencoba tersambung ulang.
 * Koneksi tidak dibuka saat import; panggil connectRedis() dari server atau skrip.
 */
const log = logger.child({ component: "redis" });

export const redis = env.REDIS_URL
  ? createClient({
      url: env.REDIS_URL,
      disableOfflineQueue: true,
      socket: {
        connectTimeout: 2000,
        reconnectStrategy: (retries) => Math.min(200 * 2 ** retries, 10_000),
      },
    })
  : null;

let lastState = null;
function setState(state, extra) {
  if (state === lastState) return;
  lastState = state;
  if (state === "ready") log.info("Redis tersambung");
  else log.warn(extra ?? {}, "Redis tidak tersedia, memakai jalur cadangan");
}

if (redis) {
  // Listener 'error' wajib ada; tanpa itu error koneksi membuat proses crash.
  redis.on("error", (err) => setState("down", { err: err.message }));
  redis.on("ready", () => setState("ready"));
}

/** true jika perintah Redis bisa dikirim saat ini. */
export const isRedisReady = () => Boolean(redis?.isReady);

/** Membuka koneksi tanpa memblokir. Aman dipanggil berulang. */
export function connectRedis() {
  if (!redis || redis.isOpen) return;
  redis.connect().catch((err) => setState("down", { err: err.message }));
}

/** Menunggu koneksi siap paling lama `timeoutMs`. Dipakai skrip CLI (seed). */
export async function waitForRedis(timeoutMs = 2000) {
  if (!redis) return false;
  connectRedis();
  const deadline = Date.now() + timeoutMs;
  while (!redis.isReady && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 50));
  }
  return redis.isReady;
}

export async function closeRedis() {
  if (!redis?.isOpen) return;
  try {
    await redis.close();
  } catch {
    redis.destroy();
  }
}

/** Status untuk /health: disabled, up, atau down. */
export function redisStatus() {
  if (!redis) return "disabled";
  return redis.isReady ? "up" : "down";
}
