import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as usersService from "./users.service.js";

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await usersService.listUsers(query);
  sendSuccess(res, {
    message: "Daftar pengguna.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function resetPassword(req, res) {
  const data = await usersService.resetPassword(
    req.user.id,
    req.validated.params.id,
  );
  sendSuccess(res, {
    message:
      "Password sementara dibuat. Catat sekarang, tidak akan ditampilkan lagi.",
    data,
  });
}

export async function updateStatus(req, res) {
  const data = await usersService.updateStatus(
    req.user.id,
    req.validated.params.id,
    req.validated.body.status,
  );
  sendSuccess(res, { message: "Status akun diperbarui.", data });
}
