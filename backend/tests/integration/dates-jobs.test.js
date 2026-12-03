import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import {
  closeDb,
  createRoom,
  createUser,
  dbDay,
  ensureBaseData,
  prisma,
} from "../helpers/integration.js";
import {
  calculateEndDate,
  todayWIB,
} from "../../src/utils/date.util.js";
import { expireLeases } from "../../src/jobs/expireLeases.job.js";

before(ensureBaseData);
after(closeDb);

test("boundary tanggal: 31 Jan + 1 bulan = 28 Feb, lalu akumulasi 2 bulan = 31 Mar", () => {
  assert.equal(calculateEndDate("2026-01-31", 1), "2026-02-28");
  assert.equal(calculateEndDate("2026-01-31", 2), "2026-03-31");
});

test("todayWIB memakai hari kalender WIB, bukan UTC", (t) => {
  // 17:30 UTC tanggal 30 Jun = 00:30 WIB tanggal 1 Jul.
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-06-30T17:30:00Z") });
  assert.equal(todayWIB(), "2026-07-01");
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-06-30T16:59:59Z") });
  assert.equal(todayWIB(), "2026-06-30");
});

async function createLease({ endOffset, pendingRenewal = false }) {
  const tenant = await createUser();
  const room = await createRoom();
  await prisma.room.update({ where: { id: room.id }, data: { status: "OCCUPIED" } });
  const lease = await prisma.lease.create({
    data: {
      userId: tenant.user.id,
      roomId: room.id,
      startDate: dbDay(endOffset - 30),
      anchorDate: dbDay(endOffset - 30),
      accumulatedMonths: 1,
      endDate: dbDay(endOffset),
    },
  });
  if (pendingRenewal) {
    await prisma.paymentTransaction.create({
      data: {
        transactionCode: `TRX-UJI-${lease.id.slice(0, 8)}`,
        userId: tenant.user.id,
        type: "RENEWAL",
        leaseId: lease.id,
        roomId: room.id,
        durationMonths: 1,
        amount: 1000,
        paymentMethod: "TRANSFER_BANK",
        proofFilePath: "payments/none.png",
      },
    });
  }
  return { lease, room, tenant };
}

test("ExpireLeasesJob: hanya sewa lewat tempo tanpa perpanjangan pending yang berakhir, idempoten", async () => {
  const expired = await createLease({ endOffset: -1 });
  const withPending = await createLease({ endOffset: -1, pendingRenewal: true });
  const lastDay = await createLease({ endOffset: 0 });

  await expireLeases();
  await expireLeases(); // run kedua tidak boleh menambah efek

  const status = async (l) =>
    (await prisma.lease.findUnique({ where: { id: l.lease.id } })).status;
  assert.equal(await status(expired), "ENDED");
  assert.equal(await status(withPending), "ACTIVE");
  assert.equal(await status(lastDay), "ACTIVE"); // endDate = hari ini belum lewat

  // Kamar tetap OCCUPIED sampai admin bertindak.
  const room = await prisma.room.findUnique({ where: { id: expired.room.id } });
  assert.equal(room.status, "OCCUPIED");

  const audits = await prisma.auditLog.findMany({
    where: { entityId: expired.lease.id, action: "LEASE_AUTO_ENDED" },
  });
  assert.equal(audits.length, 1);
  assert.equal(audits[0].actorId, null);
  const notifications = await prisma.notification.count({
    where: { userId: expired.tenant.user.id, type: "LEASE_AUTO_ENDED" },
  });
  assert.equal(notifications, 1);
});