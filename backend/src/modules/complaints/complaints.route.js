import { Router } from "express";
import { uploadSingleImage } from "../../config/multer.js";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { uploadLimiter } from "../../middlewares/rateLimit.middleware.js";
import {
  requireActiveTenant,
  requireAdmin,
} from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./complaints.controller.js";
import {
  createComplaintSchema,
  idParamsSchema,
  listAdminComplaintsQuerySchema,
  listMyComplaintsQuerySchema,
  updateComplaintSchema,
} from "./complaints.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.post(
  "/complaints",
  ...user,
  uploadLimiter,
  requireActiveTenant,
  uploadSingleImage("attachment"),
  validate({ body: createComplaintSchema }),
  controller.create,
);

// Mantan penyewa tetap bisa membaca riwayatnya (BR-19), jadi tanpa requireActiveTenant.
router.get(
  "/complaints/me",
  ...user,
  validate({ query: listMyComplaintsQuerySchema }),
  controller.listMine,
);

router.get(
  "/admin/complaints",
  ...admin,
  validate({ query: listAdminComplaintsQuerySchema }),
  controller.listAdmin,
);

router.patch(
  "/admin/complaints/:id",
  ...admin,
  validate({ params: idParamsSchema, body: updateComplaintSchema }),
  controller.update,
);

export default router;
