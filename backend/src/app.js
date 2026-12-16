import path from "node:path";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { redisStatus } from "./config/redis.js";
import { apiLimiter } from "./middlewares/rateLimit.middleware.js";
import authRoutes from "./modules/auth/auth.route.js";
import usersRoutes from "./modules/users/users.route.js";
import roomsRoutes from "./modules/rooms/rooms.route.js";
import identitiesRoutes from "./modules/identities/identities.route.js";
import filesRoutes from "./modules/files/files.route.js";
import paymentsRoutes from "./modules/payments/payments.route.js";
import leasesRoutes from "./modules/leases/leases.route.js";
import refundsRoutes from "./modules/refunds/refunds.route.js";
import billsRoutes from "./modules/bills/bills.route.js";
import complaintsRoutes from "./modules/complaints/complaints.route.js";
import notificationsRoutes from "./modules/notifications/notifications.route.js";
import dashboardRoutes from "./modules/dashboard/dashboard.route.js";
import auditRoutes from "./modules/audit/audit.route.js";
import {
  notFoundHandler,
  errorHandler,
} from "./middlewares/error.middleware.js";

const app = express();
// Jumlah proxy tepercaya; menentukan req.ip yang dipakai rate limit dan log.
app.set("trust proxy", env.TRUST_PROXY);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(pinoHttp({ logger }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    // Redis opsional: status "down" tidak membuat health gagal karena API tetap berjalan.
    res.json({ status: "ok", db: "up", redis: redisStatus() });
  } catch (err) {
    req.log.error({ err }, "Health check: database tidak dapat dijangkau");
    res.status(503).json({ status: "error", db: "down", redis: redisStatus() });
  }
});

// Hanya foto kamar yang disajikan statis. storage/private tidak pernah dipasang di sini.
app.use(
  "/storage/rooms",
  express.static(path.resolve(env.STORAGE_ROOT, "public", "rooms"), {
    index: false,
    dotfiles: "deny",
  }),
);

// Titik mount router modul. Router tiap modul dipasang di sini pada tahap masing-masing.
export const apiRouter = express.Router();
apiRouter.use("/auth", authRoutes);
apiRouter.use("/admin/users", usersRoutes);
apiRouter.use(roomsRoutes);
apiRouter.use(identitiesRoutes);
apiRouter.use("/files", filesRoutes);
apiRouter.use(paymentsRoutes);
apiRouter.use(leasesRoutes);
apiRouter.use(refundsRoutes);
apiRouter.use(billsRoutes);
apiRouter.use(complaintsRoutes);
apiRouter.use(notificationsRoutes);
apiRouter.use(dashboardRoutes);
apiRouter.use(auditRoutes);
app.use("/api/v1", apiLimiter, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
