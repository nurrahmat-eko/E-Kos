import dotenv from "dotenv";
import { z } from "zod";
dotenv.config({ quiet: true });
const emptyToUndefined = (v) => (v === "" ? undefined : v);
const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    TZ: z.string().default("Asia/Jakarta"),
    DATABASE_URL: z.string().min(1),
    // Satu origin atau beberapa origin dipisah koma, misal "https://a.com,https://b.com".
    FRONTEND_URL: z
      .string()
      .transform((v) =>
        v
          .split(",")
          .map((s) => s.trim().replace(/\/+$/, ""))
          .filter(Boolean),
      )
      .pipe(z.array(z.url()).min(1)),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().default("24h"),
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).default(10),
    STORAGE_ROOT: z.string().default("./storage"),
    API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    UPLOAD_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),
    CRON_ENABLED: z
      .enum(["true", "false"])
      .default("true")
      .transform((v) => v === "true"),
    // Jumlah reverse proxy di depan server, agar req.ip (dan rate limit) memakai IP klien asli.
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
    // Opsional. Kosong = tanpa Redis (rate limit di memori, katalog langsung dari database).
    REDIS_URL: z.preprocess(emptyToUndefined, z.url().optional()),
    CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    // String kosong (misal dari docker-compose) dianggap tidak diisi.
    SEED_ADMIN_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
    SEED_ADMIN_PASSWORD: z.preprocess(
      emptyToUndefined,
      z.string().min(8).optional(),
    ),
  })
  .transform((e) => ({
    ...e,
    // SameSite=None hanya diterima browser jika cookie juga Secure.
    COOKIE_SECURE: e.NODE_ENV === "production" || e.COOKIE_SAMESITE === "none",
  }));
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.log("Konfigurasi .env tidak valid!");
  console.log(z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}
export const env = parsed.data;
