import test from "node:test";
import assert from "node:assert/strict";
import "../helpers/env.js";
import { recordAudit, sanitizeMetadata } from "../../src/modules/audit/audit.service.js";
import { parsePagination, sendSuccess } from "../../src/utils/response.util.js";

test("sanitizeMetadata membuang key sensitif sampai level bersarang", () => {
  const clean = sanitizeMetadata({
    email: "a@b.test",
    password: "rahasia",
    temporaryPassword: "rahasia2",
    newPassword: "x",
    passwordHash: "hash",
    destinationNumber: "1234567890",
    destination_number: "1234567890",
    token: "jwt",
    nested: { authorization: "Bearer x", keep: 1, list: [{ secret: "s", ok: true }] },
  });
  assert.deepEqual(clean, {
    email: "a@b.test",
    nested: { keep: 1, list: [{ ok: true }] },
  });
});

test("sanitizeMetadata mengembalikan undefined untuk metadata kosong", () => {
  assert.equal(sanitizeMetadata(undefined), undefined);
  assert.equal(sanitizeMetadata(null), undefined);
});

test("recordAudit menulis lewat klien transaksi dengan metadata bersih", async () => {
  let captured;
  const tx = { auditLog: { create: async (args) => (captured = args) } };
  await recordAudit(tx, {
    action: "USER_PASSWORD_RESET",
    entityType: "User",
    entityId: 42,
    metadata: { password: "x", reason: "lupa" },
  });
  assert.deepEqual(captured.data, {
    actorId: null,
    action: "USER_PASSWORD_RESET",
    entityType: "User",
    entityId: "42",
    metadata: { reason: "lupa" },
  });
});

test("parsePagination memakai default dan batas maksimal", () => {
  assert.deepEqual(parsePagination({}), { page: 1, limit: 20, skip: 0, take: 20 });
  assert.deepEqual(parsePagination({ page: "3", limit: "10" }), {
    page: 3,
    limit: 10,
    skip: 20,
    take: 10,
  });
  assert.equal(parsePagination({ limit: "500" }).limit, 100);
  assert.deepEqual(parsePagination({ page: "-1", limit: "abc" }), {
    page: 1,
    limit: 20,
    skip: 0,
    take: 20,
  });
});

test("sendSuccess mengikuti format SDD 5.1", () => {
  const sent = {};
  const res = {
    status(code) {
      sent.status = code;
      return this;
    },
    json(body) {
      sent.body = body;
    },
  };
  sendSuccess(res, { status: 201, message: "Dibuat", data: { id: 1 }, meta: { page: 1, limit: 20, total: 1 } });
  assert.equal(sent.status, 201);
  assert.deepEqual(sent.body, {
    success: true,
    message: "Dibuat",
    data: { id: 1 },
    meta: { page: 1, limit: 20, total: 1 },
  });
  sendSuccess(res, {});
  assert.deepEqual(sent.body, { success: true, message: "OK", data: null });
});
