import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { authLimiter } from "../../middlewares/rateLimit.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./auth.controller.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from "./auth.schema.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  validate({ body: registerSchema }),
  controller.register,
);
router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  controller.login,
);
router.post("/logout", authenticate, enforcePasswordChanged, controller.logout);
router.get("/me", authenticate, enforcePasswordChanged, controller.me);
router.post(
  "/change-password",
  authenticate,
  enforcePasswordChanged,
  validate({ body: changePasswordSchema }),
  controller.changePassword,
);

export default router;
