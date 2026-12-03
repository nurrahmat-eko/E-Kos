import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as notificationsService from "./notifications.service.js";

export async function listMine(req, res) {
  const query = req.validated.query;
  const { items, total } = await notificationsService.listMyNotifications(
    req.user.id,
    query,
  );
  sendSuccess(res, {
    message: "Daftar notifikasi.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function readAll(req, res) {
  const data = await notificationsService.markAllAsRead(req.user.id);
  sendSuccess(res, { message: "Semua notifikasi ditandai dibaca.", data });
}

export async function readOne(req, res) {
  const data = await notificationsService.markAsRead(
    req.user.id,
    req.validated.params.id,
  );
  sendSuccess(res, { message: "Notifikasi ditandai dibaca.", data });
}
