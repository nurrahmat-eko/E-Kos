import { Router } from "express";
import { uploadSingle } from "../../config/multer.js";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { uploadLimiter } from "../../middlewares/rateLimit.middleware.js";
import {
  requireActiveTenant,
  requireAdmin,
  requireApprovedIdentity,
} from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./payments.controller.js";
import {
  billIdParamsSchema,
  decisionSchema,
  initialRentSchema,
  listPaymentsQuerySchema,
  paymentIdParamsSchema,
  receiptQuerySchema,
  renewalSchema,
  serviceBillPaymentSchema,
} from "./payments.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.post(
  "/payments/initial-rent",
  ...user,
  uploadLimiter,
  requireApprovedIdentity,
  uploadSingle("proofFile"),
  validate({ body: initialRentSchema }),
  controller.submitInitialRent,
);
router.post(
  "/payments/renewal",
  ...user,
  uploadLimiter,
  requireActiveTenant,
  uploadSingle("proofFile"),
  validate({ body: renewalSchema }),
  controller.submitRenewal,
);
// Pemilik tagihan (penyewa maupun mantan penyewa), tanpa requireActiveTenant (BR-19).
router.post(
  "/payments/service-bills/:billId",
  ...user,
  uploadLimiter,
  uploadSingle("proofFile"),
  validate({ params: billIdParamsSchema, body: serviceBillPaymentSchema }),
  controller.submitServiceBill,
);
router.get(
  "/payments/me",
  ...user,
  validate({ query: listPaymentsQuerySchema }),
  controller.listMine,
);
router.post(
  "/payments/:id/cancel",
  ...user,
  validate({ params: paymentIdParamsSchema }),
  controller.cancel,
);
router.get(
  "/payments/:id/receipt",
  ...user,
  validate({ params: paymentIdParamsSchema, query: receiptQuerySchema }),
  controller.receipt,
);

router.get(
  "/admin/payments",
  ...admin,
  validate({ query: listPaymentsQuerySchema }),
  controller.listAdmin,
);
router.patch(
  "/admin/payments/:id/decision",
  ...admin,
  validate({ params: paymentIdParamsSchema, body: decisionSchema }),
  controller.decide,
);

export default router;
