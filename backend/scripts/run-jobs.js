import { logger } from "../src/config/logger.js";
import { prisma } from "../src/config/prisma.js";
import { runAllJobs } from "../src/jobs/index.js";

// Menjalankan semua job terjadwal satu kali (pengujian manual atau pemulihan setelah server mati).
try {
  const results = await runAllJobs();
  console.log(JSON.stringify(results, null, 2));
  const failed = Object.values(results).some((r) => r.error);
  process.exitCode = failed ? 1 : 0;
} catch (err) {
  logger.error({ err }, "run-jobs gagal");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
