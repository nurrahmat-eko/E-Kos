import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as roomsService from "./rooms.service.js";

// ---------- Publik ----------

export async function listPublicRooms(req, res) {
  const query = req.validated.query;
  const { items, total } = await roomsService.listPublicRooms(query);
  sendSuccess(res, {
    message: "Daftar kamar.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function getPublicRoom(req, res) {
  const data = await roomsService.getPublicRoom(req.validated.params.id);
  sendSuccess(res, { message: "Detail kamar.", data });
}

export async function getLatestHouseRule(req, res) {
  const data = await roomsService.getLatestHouseRule();
  sendSuccess(res, { message: "Peraturan kos terbaru.", data });
}

// ---------- Admin ----------

export async function listRoomTypes(req, res) {
  const query = req.validated.query;
  const { items, total } = await roomsService.listRoomTypes(query);
  sendSuccess(res, {
    message: "Daftar tipe kamar.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function createRoomType(req, res) {
  const data = await roomsService.createRoomType(req.body);
  sendSuccess(res, { status: 201, message: "Tipe kamar dibuat.", data });
}

export async function updateRoomType(req, res) {
  const data = await roomsService.updateRoomType(
    req.validated.params.id,
    req.body,
  );
  sendSuccess(res, { message: "Tipe kamar diperbarui.", data });
}

export async function createRoom(req, res) {
  const data = await roomsService.createRoom(req.user.id, req.body, req.files);
  sendSuccess(res, { status: 201, message: "Kamar dibuat.", data });
}

export async function updateRoom(req, res) {
  const data = await roomsService.updateRoom(
    req.user.id,
    req.validated.params.id,
    req.body,
    req.files,
  );
  sendSuccess(res, { message: "Kamar diperbarui.", data });
}

export async function setPricing(req, res) {
  const data = await roomsService.setPricing(
    req.user.id,
    req.validated.params.roomTypeId,
    req.body.monthlyPrice,
  );
  sendSuccess(res, { message: "Harga bulanan disimpan.", data });
}

export async function setDiscounts(req, res) {
  const data = await roomsService.setDiscounts(req.user.id, req.body.discounts);
  sendSuccess(res, { message: "Diskon disimpan.", data });
}

export async function publishHouseRule(req, res) {
  const data = await roomsService.publishHouseRule(
    req.user.id,
    req.body.content,
  );
  sendSuccess(res, {
    status: 201,
    message: "Peraturan kos versi baru diterbitkan.",
    data,
  });
}
