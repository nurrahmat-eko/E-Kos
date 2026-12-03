import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import {
  closeDb,
  createAdmin,
  createApprovedUser,
  createRoom,
  ensureBaseData,
  prisma,
  rentRoom,
  setRefundStatus,
  submitRefund,
  submitRenewal,
} from "../helpers/integration.js";

before(ensureBaseData);
after(closeDb);

async function newTenant(admin) {
  const tenant = await createApprovedUser();
  const rented = await rentRoom(tenant, admin, await createRoom());
  return { tenant, ...rented };
}

test("blokir dua arah: refund pending memblokir perpanjangan", async () => {
  const admin = await createAdmin();
  const { tenant, paymentId } = await newTenant(admin);

  const refund = await submitRefund(tenant.token, paymentId);
  assert.equal(refund.status, 201, JSON.stringify(refund.body));

  const renewal = await submitRenewal(tenant.token);
  assert.equal(renewal.status, 409);
  assert.equal(renewal.body.error.code, "REFUND_IN_PROGRESS");
});

test("blokir dua arah: perpanjangan pending memblokir refund sewa awal", async () => {
  const admin = await createAdmin();
  const { tenant, paymentId } = await newTenant(admin);

  const renewal = await submitRenewal(tenant.token);
  assert.equal(renewal.status, 201, JSON.stringify(renewal.body));

  const refund = await submitRefund(tenant.token, paymentId);
  assert.equal(refund.status, 409);
  assert.equal(refund.body.error.code, "REFUND_NOT_ALLOWED");
});

test("pengajuan ulang hanya 1x: percobaan ketiga REFUND_LIMIT_REACHED", async () => {
  const admin = await createAdmin();
  const { tenant, paymentId } = await newTenant(admin);

  const first = await submitRefund(tenant.token, paymentId);
  assert.equal(first.status, 201);
  assert.equal(first.body.data.attemptNumber, 1);

  // Pengajuan saat masih diproses ditolak.
  const dup = await submitRefund(tenant.token, paymentId);
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, "REFUND_ACTIVE_EXISTS");

  const rejected1 = await setRefundStatus(admin.token, first.body.data.id, {
    status: "REJECTED",
    decisionReason: "Nomor tujuan tidak valid",
  });
  assert.equal(rejected1.status, 200, JSON.stringify(rejected1.body));

  const second = await submitRefund(tenant.token, paymentId);
  assert.equal(second.status, 201, JSON.stringify(second.body));
  assert.equal(second.body.data.attemptNumber, 2);

  const rejected2 = await setRefundStatus(admin.token, second.body.data.id, {
    status: "REJECTED",
    decisionReason: "Nomor tujuan tidak valid",
  });
  assert.equal(rejected2.status, 200);

  const third = await submitRefund(tenant.token, paymentId);
  assert.equal(third.status, 409);
  assert.equal(third.body.error.code, "REFUND_LIMIT_REACHED");
});

test("pengajuan ulang setelah 24 jam sejak penolakan ditolak", async () => {
  const admin = await createAdmin();
  const { tenant, paymentId } = await newTenant(admin);

  const first = await submitRefund(tenant.token, paymentId);
  assert.equal(first.status, 201);
  const rejected = await setRefundStatus(admin.token, first.body.data.id, {
    status: "REJECTED",
    decisionReason: "Nomor tujuan tidak valid",
  });
  assert.equal(rejected.status, 200);

  await prisma.refundRequest.update({
    where: { id: first.body.data.id },
    data: { decidedAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
  });

  const second = await submitRefund(tenant.token, paymentId);
  assert.equal(second.status, 409);
  assert.equal(second.body.error.code, "REFUND_WINDOW_CLOSED");
});

test("refund pertama setelah 24 jam sejak pembayaran disetujui ditolak", async () => {
  const admin = await createAdmin();
  const { tenant, paymentId } = await newTenant(admin);
  await prisma.paymentTransaction.update({
    where: { id: paymentId },
    data: { decidedAt: new Date(Date.now() - 25 * 60 * 60 * 1000) },
  });
  const res = await submitRefund(tenant.token, paymentId);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "REFUND_WINDOW_CLOSED");
});