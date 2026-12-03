import { Router } from "express";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./bills.controller.js";
import {
  cancelBillSchema,
  createBillSchema,
  createServiceSchema,
  idParamsSchema,
  listBillsQuerySchema,
  listServicesQuerySchema,
  myBillsQuerySchema,
  updateServiceSchema,
} from "./bills.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.get(
  "/admin/services",
  ...admin,
  validate({ query: listServicesQuerySchema }),
  controller.listServices,
);
router.post(
  "/admin/services",
  ...admin,
  validate({ body: createServiceSchema }),
  controller.createService,
);
router.patch(
  "/admin/services/:id",
  ...admin,
  validate({ params: idParamsSchema, body: updateServiceSchema }),
  controller.updateService,
);

router.get(
  "/admin/bills",
  ...admin,
  validate({ query: listBillsQuerySchema }),
  controller.listAdminBills,
);
router.post(
  "/admin/bills",
  ...admin,
  validate({ body: createBillSchema }),
  controller.createBill,
);
router.patch(
  "/admin/bills/:id/cancel",
  ...admin,
  validate({ params: idParamsSchema, body: cancelBillSchema }),
  controller.cancelBill,
);

// Mantan penyewa tetap bisa melihat tagihannya (BR-19), jadi tanpa requireActiveTenant.
router.get(
  "/bills/me",
  ...user,
  validate({ query: myBillsQuerySchema }),
  controller.listMine,
);

export default router;
