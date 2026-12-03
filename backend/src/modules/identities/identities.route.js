import { Router } from "express";
import { uploadSingle } from "../../config/multer.js";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { uploadLimiter } from "../../middlewares/rateLimit.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./identities.controller.js";
import {
  decisionSchema,
  identityIdParamsSchema,
  listIdentitiesQuerySchema,
  uploadIdentitySchema,
} from "./identities.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.post(
  "/identity",
  ...user,
  uploadLimiter,
  uploadSingle("documentFile"),
  validate({ body: uploadIdentitySchema }),
  controller.upload,
);
router.get("/identity/me", ...user, controller.me);

router.get(
  "/admin/identities",
  ...admin,
  validate({ query: listIdentitiesQuerySchema }),
  controller.list,
);
router.patch(
  "/admin/identities/:id/decision",
  ...admin,
  validate({ params: identityIdParamsSchema, body: decisionSchema }),
  controller.decide,
);

export default router;
