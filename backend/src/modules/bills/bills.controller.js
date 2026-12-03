import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as billsService from "./bills.service.js";

export async function listServices(req, res) {
  const query = req.validated.query;
  const { items, total } = await billsService.listServices(query);
  sendSuccess(res, {
    message: "Daftar layanan tambahan.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function createService(req, res) {
  const data = await billsService.createService(req.body);
  sendSuccess(res, { status: 201, message: "Layanan tambahan dibuat.", data });
}

export async function updateService(req, res) {
  const data = await billsService.updateService(
    req.validated.params.id,
    req.body,
  );
  sendSuccess(res, { message: "Layanan tambahan diperbarui.", data });
}

export async function createBill(req, res) {
  const data = await billsService.createBill(req.user.id, req.body);
  sendSuccess(res, { status: 201, message: "Tagihan dibuat.", data });
}

export async function listAdminBills(req, res) {
  const query = req.validated.query;
  const { items, total } = await billsService.listAdminBills(query);
  sendSuccess(res, {
    message: "Daftar tagihan.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function cancelBill(req, res) {
  const data = await billsService.cancelBill(
    req.user.id,
    req.validated.params.id,
    req.body.cancelReason,
  );
  sendSuccess(res, { message: "Tagihan dibatalkan.", data });
}

export async function listMine(req, res) {
  const query = req.validated.query;
  const { items, total } = await billsService.listMyBills(req.user.id, query);
  sendSuccess(res, {
    message: "Tagihan saya.",
    data: items,
    meta: buildMeta(query, total),
  });
}
