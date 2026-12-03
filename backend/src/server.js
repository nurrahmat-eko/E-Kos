import app from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { startJobs } from "./jobs/index.js";
const SHUTDOWN_TIMEOUT_MS = 10_000;
const server = app.listen(env.PORT, () => {
  logger.info(`Server berjalan di http://localhost:${env.PORT}`);
});
const stopJobs = env.CRON_ENABLED ? startJobs() : null;
let shuttingDown = false;
/**
 * Menutup server secara tertib: cron berhenti, koneksi HTTP baru ditolak, request
 * yang berjalan diselesaikan, lalu koneksi database ditutup. Jika lewat 10 detik,
 * proses dipaksa keluar.
 */
function shutdown(signal, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Menutup server...");
  const forceExit = setTimeout(() => {
    logger.error("Shutdown melebihi 10 detik, proses dipaksa keluar");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();
  try {
    stopJobs?.();
  } catch (err) {
    logger.error({ err }, "Gagal menghentikan cron");
  }
  server.close(async (closeErr) => {
    if (closeErr) logger.error({ err: closeErr }, "Gagal menutup server HTTP");
    try {
      await prisma.$disconnect();
    } catch (err) {
      logger.error({ err }, "Gagal memutus koneksi database");
      exitCode = 1;
    }
    logger.info("Server berhenti");
    process.exit(closeErr ? 1 : exitCode);
  });
  // Koneksi keep-alive yang menganggur tidak menahan server.close.
  server.closeIdleConnections();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "unhandledRejection");
  shutdown("unhandledRejection", 1);
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaughtException");
  shutdown("uncaughtException", 1);
});
