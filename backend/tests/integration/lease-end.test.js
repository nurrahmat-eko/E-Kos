import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import {
  app,
  bearer,
  closeDb,
  createAdmin,
  createApprovedUser,
  createRoom,
  dbDay,
  decidePayment,
  ensureBaseData,
  prisma,
  request,
  rentRoom,
  submitRenewal,
} from "../helpers/integration.js";

before(ensureBaseData);
after(closeDb);

/** Sewa dengan perpanjangan pending, lalu tanggal akhir digeser ke kemarin. */
async function leasePastEndWithPendingRenewal() {
  const admin = await createAdmin();
  const tenant = await createApprovedUser();
  const { leaseId } = await rentRoom(tenant, admin, await createRoom());
  const renewal = await submitRenewal(tenant.token);
  assert.equal(renewal.status, 201, JSON.stringify(renewal.body));
  await prisma.lease.update({ where: { id: leaseId }, data: { endDate: dbDay(-1) } });
  return { admin, tenant, leaseId, renewalId: renewal.body.data.id };
}

test("pembatalan perpanjangan setelah endDate lewat: sewa langsung ENDED", async () => {
  const { tenant, leaseId, renewalId } = await leasePastEndWithPendingRenewal();
  const res = await request(app)
    .post(`/api/v1/payments/${renewalId}/cancel`)
    .set(bearer(tenant.token));
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const lease = await prisma.lease.findUnique({ where: { id: leaseId } });
  assert.equal(lease.status, "ENDED");
  const room = await prisma.room.findUnique({ where: { id: lease.roomId } });
  assert.equal(room.status, "OCCUPIED");
});

test("penolakan perpanjangan setelah endDate lewat: sewa langsung ENDED", async () => {
  const { admin, leaseId, renewalId } = await leasePastEndWithPendingRenewal();
  const res = await decidePayment(admin.token, renewalId, {
    status: "REJECTED",
    rejectionReason: "Bukti tidak valid",
  });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  const lease = await prisma.lease.findUnique({ where: { id: leaseId } });
  assert.equal(lease.status, "ENDED");
});

test("penolakan perpanjangan sebelum endDate lewat: sewa tetap ACTIVE", async () => {
  const admin = await createAdmin();
  const tenant = await createApprovedUser();
  const { leaseId } = await rentRoom(tenant, admin, await createRoom());
  const renewal = await submitRenewal(tenant.token);
  const res = await decidePayment(admin.token, renewal.body.data.id, {
    status: "REJECTED",
    rejectionReason: "Bukti tidak valid",
  });
  assert.equal(res.status, 200);
  const lease = await prisma.lease.findUnique({ where: { id: leaseId } });
  assert.equal(lease.status, "ACTIVE");
});