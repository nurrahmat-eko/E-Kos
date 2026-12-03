import { buildMeta, sendSuccess } from "../../utils/response.util.js";
import { writeReceiptPdf } from "../../utils/receiptPdf.util.js";
import * as paymentsService from "./payments.service.js";

export async function submitInitialRent(req, res) {
  const data = await paymentsService.submitInitialRentPayment(
    req.user.id,
    req.body,
    req.file,
  );
  sendSuccess(res, {
    status: 201,
    message: "Pembayaran simulasi terkirim dan menunggu verifikasi.",
    data,
  });
}

export async function submitRenewal(req, res) {
  const data = await paymentsService.submitRenewalPayment(
    req.user.id,
    req.activeLease,
    req.body,
    req.file,
  );
  sendSuccess(res, {
    status: 201,
    message: "Perpanjangan simulasi terkirim dan menunggu verifikasi.",
    data,
  });
}

export async function submitServiceBill(req, res) {
  const data = await paymentsService.submitServiceBillPayment(
    req.user.id,
    req.validated.params.billId,
    req.body,
    req.file,
  );
  sendSuccess(res, {
    status: 201,
    message: "Pembayaran tagihan terkirim dan menunggu verifikasi.",
    data,
  });
}

export async function cancel(req, res) {
  const data = await paymentsService.cancelPayment(
    req.user.id,
    req.validated.params.id,
  );
  sendSuccess(res, { message: "Pembayaran dibatalkan.", data });
}

export async function listMine(req, res) {
  const query = req.validated.query;
  const { items, total } = await paymentsService.listMyPayments(
    req.user.id,
    query,
  );
  sendSuccess(res, {
    message: "Riwayat pembayaran.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function receipt(req, res) {
  const data = await paymentsService.getReceipt(
    req.user,
    req.validated.params.id,
  );
  if (req.validated.query.format === "pdf") {
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${data.receiptNumber}.pdf"`,
      "Cache-Control": "private, no-store",
    });
    writeReceiptPdf(data, res);
    return;
  }
  sendSuccess(res, { message: "Bukti transaksi.", data });
}

export async function listAdmin(req, res) {
  const query = req.validated.query;
  const { items, total } = await paymentsService.listAdminPayments(query);
  sendSuccess(res, {
    message: "Antrean pembayaran.",
    data: items,
    meta: buildMeta(query, total),
  });
}

export async function decide(req, res) {
  const data = await paymentsService.decidePayment(
    req.user.id,
    req.validated.params.id,
    req.body,
  );
  sendSuccess(res, { message: "Keputusan pembayaran disimpan.", data });
}
