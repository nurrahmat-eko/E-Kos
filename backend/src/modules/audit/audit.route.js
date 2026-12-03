import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./audit.controller.js";
import { listAuditLogsQuerySchema } from "./audit.schema.js";

// Dipasang di /api/v1.
const router = Router();

router.get(
  "/admin/audit-logs",
  authenticate,
  enforcePasswordChanged,
  requireAdmin,
  validate({ query: listAuditLogsQuerySchema }),
  controller.list,
);

export default router;
