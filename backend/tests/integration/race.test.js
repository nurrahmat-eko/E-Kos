import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import {
  closeDb,
  countPrivateFiles,
  createApprovedUser,
  createRoom,
  ensureBaseData,
  prisma,
  submitInitialRent,
} from "../helpers/integration.js";

before(ensureBaseData);
after(closeDb);

test("2 pembayaran paralel untuk kamar yang sama: tepat 1 berhasil, berkas yang kalah dihapus", async () => {
  const room = await createRoom();
  const [a, b] = await Promise.all([createApprovedUser(), createApprovedUser()]);
  const filesBefore = countPrivateFiles("payments");

  const [resA, resB] = await Promise.all([
    submitInitialRent(a.token, room.id),
    submitInitialRent(b.token, room.id),
  ]);

  const statuses = [resA.status, resB.status].sort();
  assert.deepEqual(statuses, [201, 409], JSON.stringify([resA.body, resB.body]));
  const loser = resA.status === 409 ? resA : resB;
  assert.equal(loser.body.error.code, "ROOM_UNAVAILABLE");

  const rows = await prisma.paymentTransaction.findMany({ where: { roomId: room.id } });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, "PENDING_VERIFICATION");

  const reloaded = await prisma.room.findUnique({ where: { id: room.id } });
  assert.equal(reloaded.status, "LOCKED");

  // Hanya berkas milik pemenang yang tersisa.
  assert.equal(countPrivateFiles("payments"), filesBefore + 1);
});