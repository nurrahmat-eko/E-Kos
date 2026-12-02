// Diimpor paling awal oleh unit test agar src/config/env.js lolos validasi tanpa
// bergantung pada .env, dan agar berkas uji tidak menyentuh storage asli.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const defaults = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/ekos_test",
  FRONTEND_URL: "http://localhost:5173",
  JWT_SECRET: "test_secret_test_secret_test_secret_123",
};
for (const [key, value] of Object.entries(defaults)) {
  process.env[key] ??= value;
}

export const TEST_STORAGE_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "ekos-test-"));
process.env.STORAGE_ROOT = TEST_STORAGE_ROOT;
