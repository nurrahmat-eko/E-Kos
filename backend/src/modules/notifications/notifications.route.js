import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./notifications.controller.js";
import {
  idParamsSchema,
  listNotificationsQuerySchema,
} from "./notifications.schema.js";

// Dipasang di /api/v1.
const router = Router();
const user = [authenticate, enforcePasswordChanged];

router.get(
  "/notifications/me",
  ...user,
  validate({ query: listNotificationsQuerySchema }),
  controller.listMine,
);
// Didaftarkan sebelum /:id/read agar "read-all" tidak pernah dibaca sebagai :id.
router.patch("/notifications/read-all", ...user, controller.readAll);
router.patch(
  "/notifications/:id/read",
  ...user,
  validate({ params: idParamsSchema }),
  controller.readOne,
);

export default router;
