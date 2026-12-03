import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./leases.controller.js";
import { listLeasesQuerySchema, manualLeaseSchema } from "./leases.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.get("/leases/me", ...user, controller.me);
router.get(
  "/admin/leases",
  ...admin,
  validate({ query: listLeasesQuerySchema }),
  controller.list,
);
router.post(
  "/admin/leases/manual",
  ...admin,
  validate({ body: manualLeaseSchema }),
  controller.createManual,
);

export default router;
