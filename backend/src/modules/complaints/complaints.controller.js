import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as complaintsService from "./complaints.service.js";

export async function create(req, res) {
  const data = await complaintsService.createComplaint(
    req.user.id,
    req.activeLease,
    req.body,
    req.file,
  );
  sendSuccess(res, { status: 201, message: "Pengaduan terkirim.", data });
}

export async function listMine(req, res) {
  const query = req.validated.query;
  const { items, total } = await complaintsService.listMyComplaints(
    req.user.id,
    query,
  );
  sendSuccess(res, {
    message: "Daftar pengaduan Anda.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function listAdmin(req, res) {
  const query = req.validated.query;
  const { items, total } = await complaintsService.listAdminComplaints(query);
  sendSuccess(res, {
    message: "Daftar pengaduan.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function update(req, res) {
  const data = await complaintsService.updateComplaint(
    req.user.id,
    req.validated.params.id,
    req.body,
  );
  sendSuccess(res, { message: "Pengaduan diperbarui.", data });
}
