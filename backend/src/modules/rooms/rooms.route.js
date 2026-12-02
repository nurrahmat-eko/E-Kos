import { Router } from "express";
import { uploadRoomPhotos } from "../../config/multer.js";
import {
  authenticate,
  enforcePasswordChanged,
} from "../../middlewares/auth.middleware.js";
import { uploadLimiter } from "../../middlewares/rateLimit.middleware.js";
import { requireAdmin } from "../../middlewares/rbac.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as controller from "./rooms.controller.js";
import {
  createRoomSchema,
  createRoomTypeSchema,
  discountsSchema,
  houseRuleSchema,
  idParamsSchema,
  listRoomTypesQuerySchema,
  pricingSchema,
  publicRoomsQuerySchema,
  roomTypeIdParamsSchema,
  updateRoomSchema,
  updateRoomTypeSchema,
} from "./rooms.schema.js";

// Dipasang di /api/v1. Middleware admin dipasang per rute, bukan router.use,
// agar tidak berlaku untuk rute publik atau modul lain.
const router = Router();
const admin = [authenticate, enforcePasswordChanged, requireAdmin];

// ---------- Publik ----------
router.get(
  "/public/rooms",
  validate({ query: publicRoomsQuerySchema }),
  controller.listPublicRooms,
);
router.get(
  "/public/rooms/:id",
  validate({ params: idParamsSchema }),
  controller.getPublicRoom,
);
router.get("/public/house-rules/latest", controller.getLatestHouseRule);

// ---------- Admin: tipe kamar ----------
router.get(
  "/admin/room-types",
  ...admin,
  validate({ query: listRoomTypesQuerySchema }),
  controller.listRoomTypes,
);
router.post(
  "/admin/room-types",
  ...admin,
  validate({ body: createRoomTypeSchema }),
  controller.createRoomType,
);
router.patch(
  "/admin/room-types/:id",
  ...admin,
  validate({ params: idParamsSchema, body: updateRoomTypeSchema }),
  controller.updateRoomType,
);

// ---------- Admin: kamar (JSON atau multipart, field foto `photos`) ----------
router.post(
  "/admin/rooms",
  ...admin,
  uploadLimiter,
  uploadRoomPhotos(),
  validate({ body: createRoomSchema }),
  controller.createRoom,
);
router.patch(
  "/admin/rooms/:id",
  ...admin,
  uploadLimiter,
  uploadRoomPhotos(),
  validate({ params: idParamsSchema, body: updateRoomSchema }),
  controller.updateRoom,
);

// ---------- Admin: harga, diskon, peraturan ----------
router.put(
  "/admin/pricing/:roomTypeId",
  ...admin,
  validate({ params: roomTypeIdParamsSchema, body: pricingSchema }),
  controller.setPricing,
);
router.put(
  "/admin/discounts",
  ...admin,
  validate({ body: discountsSchema }),
  controller.setDiscounts,
);
router.post(
  "/admin/house-rules",
  ...admin,
  validate({ body: houseRuleSchema }),
  controller.publishHouseRule,
);

export default router;
