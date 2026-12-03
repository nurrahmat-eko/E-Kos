import app from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { startJobs } from "./jobs/index.js";

const server = app.listen(env.PORT, () => {
  logger.info(`Server berjalan di http://localhost:${env.PORT}`);
});

const stopJobs = env.CRON_ENABLED ? startJobs() : null;

function shutdown(signal) {
  logger.info(`${signal} diterima, menutup server...`);
  stopJobs?.();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
