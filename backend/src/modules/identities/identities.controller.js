import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as identitiesService from "./identities.service.js";

export async function upload(req, res) {
  const data = await identitiesService.uploadIdentity(
    req.user.id,
    req.body,
    req.file,
  );
  sendSuccess(res, {
    status: 201,
    message: "Identitas berhasil diunggah.",
    data,
  });
}

export async function me(req, res) {
  const data = await identitiesService.getMyIdentity(req.user.id);
  sendSuccess(res, { message: "Status identitas.", data });
}

export async function list(req, res) {
  const query = req.validated.query;
  const { items, total } = await identitiesService.listIdentities(query);
  sendSuccess(res, {
    message: "Antrean verifikasi identitas.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function decide(req, res) {
  const data = await identitiesService.decideIdentity(
    req.user.id,
    req.validated.params.id,
    req.body,
  );
  sendSuccess(res, { message: "Keputusan identitas disimpan.", data });
}
