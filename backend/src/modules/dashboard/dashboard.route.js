import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./dashboard.controller.js";
import { reportExportQuerySchema, reportQuerySchema } from "./dashboard.schema.js";

// Dipasang di /api/v1.
const router = Router();
const admin = [authenticate, enforcePasswordChanged, requireAdmin];

router.get("/admin/dashboard", ...admin, controller.dashboard);
router.get(
  "/admin/reports",
  ...admin,
  validate({ query: reportQuerySchema }),
  controller.report,
);
router.get(
  "/admin/reports/export",
  ...admin,
  validate({ query: reportExportQuerySchema }),
  controller.exportReport,
);

export default router;
