import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import {
  app,
  bearer,
  closeDb,
  createAdmin,
  createApprovedUser,
  createRoom,
  createUser,
  ensureBaseData,
  prisma,
  request,
  rentRoom,
  submitInitialRent,
} from "../helpers/integration.js";
import { createLogger } from "../../src/config/logger.js";

before(ensureBaseData);
after(closeDb);

test("IDOR: berkas dan bukti transaksi milik orang lain ditolak 403, pemilik dan admin boleh", async () => {
  const owner = await createApprovedUser();
  const other = await createUser();
  const admin = await createAdmin();
  const room = await createRoom();

  const submitted = await submitInitialRent(owner.token, room.id);
  assert.equal(submitted.status, 201);
  const { id, proofFileUrl } = submitted.body.data;

  const asOwner = await request(app).get(proofFileUrl).set(owner.headers);
  assert.equal(asOwner.status, 200);
  const asAdmin = await request(app).get(proofFileUrl).set(admin.headers);
  assert.equal(asAdmin.status, 200);
  const asOther = await request(app).get(proofFileUrl).set(other.headers);
  assert.equal(asOther.status, 403);
  assert.equal(asOther.body.error.code, "FORBIDDEN");

  const receiptOwner = await request(app).get(`/api/v1/payments/${id}/receipt`).set(owner.headers);
  assert.equal(receiptOwner.status, 200);
  const receiptOther = await request(app).get(`/api/v1/payments/${id}/receipt`).set(other.headers);
  assert.equal(receiptOther.status, 403);
  assert.equal(receiptOther.body.error.code, "FORBIDDEN");
});

test("IDOR: lampiran pengaduan milik orang lain ditolak 403", async () => {
  const admin = await createAdmin();
  const tenant = await createApprovedUser();
  const other = await createUser();
  await rentRoom(tenant, admin, await createRoom());

  const created = await request(app)
    .post("/api/v1/complaints")
    .set(tenant.headers)
    .field("title", "Lampu mati total")
    .field("description", "Lampu kamar mati.")
    .attach("attachment", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]), {
      filename: "foto.png",
      contentType: "image/png",
    });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const url = created.body.data.attachmentUrl;
  assert.equal((await request(app).get(url).set(tenant.headers)).status, 200);
  assert.equal((await request(app).get(url).set(other.headers)).status, 403);
});

test("akun INACTIVE langsung ditolak pada request berikutnya dengan token lama", async () => {
  const admin = await createAdmin();
  const victim = await createUser();

  const before = await request(app).get("/api/v1/auth/me").set(victim.headers);
  assert.equal(before.status, 200);

  const off = await request(app)
    .patch(`/api/v1/admin/users/${victim.user.id}/status`)
    .set(admin.headers)
    .send({ status: "INACTIVE" });
  assert.equal(off.status, 200, JSON.stringify(off.body));

  const after = await request(app).get("/api/v1/auth/me").set(victim.headers);
  assert.equal(after.status, 403);
  assert.equal(after.body.error.code, "ACCOUNT_INACTIVE");
});

test("log Pino menyensor password dan destinationNumber", () => {
  const lines = [];
  const stream = new Writable({
    write(chunk, enc, cb) {
      lines.push(chunk.toString());
      cb();
    },
  });
  const log = createLogger(stream, "info");
  log.info({ password: "RahasiaSatu1!", destinationNumber: "9988776655" }, "tingkat atas");
  log.info({ user: { password: "RahasiaDua2!", newPassword: "RahasiaTiga3!" } }, "bersarang");
  log.info({ refund: { destinationNumber: "1122334455" } }, "bersarang refund");
  log.info(
    {
      req: {
        headers: { authorization: "Bearer tokenrahasia", cookie: "ekos_token=tokenrahasia" },
        body: { password: "RahasiaEmpat4!", destinationNumber: "5566778899" },
      },
    },
    "request",
  );
  const output = lines.join("");
  for (const secret of [
    "RahasiaSatu1!", "9988776655", "RahasiaDua2!", "RahasiaTiga3!",
    "1122334455", "tokenrahasia", "RahasiaEmpat4!", "5566778899",
  ]) {
    assert.ok(!output.includes(secret), `Log memuat nilai sensitif: ${secret}`);
  }
  assert.ok(output.includes("[REDACTED]"));
});

test("request dengan header Authorization tanpa token valid ditolak 401", async () => {
  const res = await request(app).get("/api/v1/auth/me").set(bearer("bukan-token"));
  assert.equal(res.status, 401);
});

test("pembayaran sewa awal tanpa berkas bukti ditolak", async () => {
  const user = await createApprovedUser();
  const room = await createRoom();
  const res = await request(app)
    .post("/api/v1/payments/initial-rent")
    .set(user.headers)
    .field("roomId", room.id)
    .field("durationMonths", "1")
    .field("ruleAcknowledged", "true")
    .field("paymentMethod", "TRANSFER_BANK");
  assert.ok([400].includes(res.status), String(res.status));
  assert.equal(await prisma.paymentTransaction.count({ where: { roomId: room.id } }), 0);
});