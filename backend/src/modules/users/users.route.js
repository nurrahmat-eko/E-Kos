import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./users.controller.js";
import {
  listUsersQuerySchema,
  updateStatusBodySchema,
  userIdParamsSchema,
} from "./users.schema.js";

// Dipasang di /api/v1/admin/users
const router = Router();

router.use(authenticate, enforcePasswordChanged, requireAdmin);

router.get("/", validate({ query: listUsersQuerySchema }), controller.list);
router.post(
  "/:id/reset-password",
  validate({ params: userIdParamsSchema }),
  controller.resetPassword,
);
router.patch(
  "/:id/status",
  validate({ params: userIdParamsSchema, body: updateStatusBodySchema }),
  controller.updateStatus,
);

export default router;
