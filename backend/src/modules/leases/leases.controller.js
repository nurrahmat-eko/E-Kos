import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as leasesService from "./leases.service.js";

export async function me(req, res) {
  const data = await leasesService.getMyLeases(req.user.id);
  sendSuccess(res, { message: "Sewa saya.", data });
}

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await leasesService.listLeases(query);
  sendSuccess(res, {
    message: "Daftar sewa.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function createManual(req, res) {
  const data = await leasesService.createManualLease(req.user.id, req.body);
  sendSuccess(res, { status: 201, message: "Sewa manual dibuat.", data });
}
