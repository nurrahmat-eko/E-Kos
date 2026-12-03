import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import * as refundsService from "./refunds.service.js";

export async function create(req, res) {
    const data = await refundsService.submitRefund(
        req.user.id,
        req.activeLease,
        req.body,
    );
    sendSuccess(res, {
        status: 201,
        message: "Pengajuan refund diterima dan menunggu tinjauan.",
        data,
    });
}

export async function listMine(req, res) {
    const query = req.validated.query;
    const { items, total } = await refundsService.listMyRefunds(
        req.user.id,
        query,
    );
    sendSuccess(res, {
        message: "Refund saya.",
        data: items,
        meta: buildMeta(query, total),
    });
}

export async function listAdmin(req, res) {
    const query = req.validated.query;
    const { items, total } = await refundsService.listAdminRefunds(query);
    sendSuccess(res, {
        message: "Antrean refund.",
        data: items,
        meta: buildMeta(query, total),
    });
}

export async function detail(req, res) {
    const data = await refundsService.getAdminRefund(req.validated.params.id);
    sendSuccess(res, { message: "Detail refund.", data });
}

export async function updateStatus(req, res) {
    const data = await refundsService.updateRefundStatus(
        req.user.id,
        req.validated.params.id,
        req.body,
    );
    sendSuccess(res, { message: "Status refund diperbarui.", data });
}