import { Router } from "express";
import {
    authenticate,
    enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import {
    requireActiveTenant,
    requireAdmin,
} from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./refunds.controller.js";
import {
    createRefundSchema,
    listRefundsQuerySchema,
    refundIdParamsSchema,
    updateRefundStatusSchema,
} from "./refunds.schema.js";

// Dipasang di /api/v1. Middleware dipasang per rute agar tidak berlaku untuk modul lain.
const router = Router();
const user = [authenticate, enforcePasswordChanged];
const admin = [...user, requireAdmin];

router.post(
    "/refunds",
    ...user,
    requireActiveTenant,
    validate({ body: createRefundSchema }),
    controller.create,
);
// Mantan penyewa tetap boleh melihat refund miliknya (BR-19), jadi tanpa requireActiveTenant.
router.get(
    "/refunds/me",
    ...user,
    validate({ query: listRefundsQuerySchema }),
    controller.listMine,
);

router.get(
    "/admin/refunds",
    ...admin,
    validate({ query: listRefundsQuerySchema }),
    controller.listAdmin,
);
router.get(
    "/admin/refunds/:id",
    ...admin,
    validate({ params: refundIdParamsSchema }),
    controller.detail,
);
router.patch(
    "/admin/refunds/:id/status",
    ...admin,
    validate({ params: refundIdParamsSchema, body: updateRefundStatusSchema }),
    controller.updateStatus,
);

export default router;