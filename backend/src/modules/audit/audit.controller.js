import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import { listAuditLogs } from "./audit.service.js";

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await listAuditLogs(query);
  sendSuccess(res, {
    message: "Riwayat audit.",
    data: items,
    meta: buildMeta(query, total),
  });
}
