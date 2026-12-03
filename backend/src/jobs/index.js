import cron from "node-cron";
import { logger } from "../config/logger.js";
import { WIB_TIMEZONE } from "../utils/date.util.js";
import { expireLeases } from "./expireLeases.job.js";
import { leaseReminder } from "./leaseReminder.job.js";
import { markOverdueBills } from "./markOverdueBills.job.js";

export const CRON_EXPRESSION = "0 0 * * *";

const JOBS = [
  { name: "expireLeases", run: expireLeases },
  { name: "markOverdueBills", run: markOverdueBills },
  { name: "leaseReminder", run: leaseReminder },
];

/** Menjalankan semua job berurutan. Kegagalan satu job tidak menghentikan job lain. */
export async function runAllJobs() {
  const results = {};
  for (const job of JOBS) {
    try {
      results[job.name] = await job.run();
    } catch (err) {
      logger.child({ job: job.name }).error({ err }, "Job gagal");
      results[job.name] = { error: err.message };
    }
  }
  return results;
}

/** Mendaftarkan cron harian 00:00 WIB. Mengembalikan fungsi untuk menghentikannya. */
export function startJobs() {
  const task = cron.schedule(CRON_EXPRESSION, () => runAllJobs(), {
    timezone: WIB_TIMEZONE,
  });
  logger.info({ cron: CRON_EXPRESSION, timezone: WIB_TIMEZONE }, "Cron job aktif");
  return () => task.stop();
}
