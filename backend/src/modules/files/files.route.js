import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./files.controller.js";
import { fileParamsSchema } from "./files.schema.js";

// Dipasang di /api/v1/files
const router = Router();

router.get(
  "/:category/:filename",
  authenticate,
  enforcePasswordChanged,
  validate({ params: fileParamsSchema }),
  controller.getFile,
);

export default router;
