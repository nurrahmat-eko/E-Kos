import { prisma } from "../../config/prisma.js";
import {
  addCalendarMonths,
  diffDays,
  fromDbDate,
  todayWIB,
  toDbDate,
  wibDayBounds,
} from "../../utils/date.util.js";

const HOUR_MS = 60 * 60 * 1000;
const PAYMENT_OVERDUE_MS = 24 * HOUR_MS;
const REFUND_OVERDUE_MS = 48 * HOUR_MS;
const ENDING_SOON_DAYS = 7;

const ROOM_STATUSES = ["AVAILABLE", "LOCKED", "OCCUPIED", "MAINTENANCE"];

function monthBoundsWIB() {
  const today = todayWIB();
  const first = `${today.slice(0, 8)}01`;
  const next = addCalendarMonths(first, 1);
  return {
    label: today.slice(0, 7),
    start: wibDayBounds(first).start,
    end: wibDayBounds(next).start,
  };
}

export async function getDashboard() {
  const now = Date.now();
  const today = todayWIB();
  const soonLimit = new Date(
    toDbDate(today).getTime() + ENDING_SOON_DAYS * 24 * HOUR_MS,
  );
  const month = monthBoundsWIB();

  const [
    roomGroups,
    lockedPayments,
    activeTenants,
    identityGroups,
    pendingPayments,
    openRefunds,
    billGroups,
    complaintGroups,
    endingLeases,
    occupiedRooms,
    monthPayments,
  ] = await Promise.all([
    prisma.room.groupBy({ by: ["status"], _count: { _all: true } }),
    // Kamar LOCKED dikunci oleh pembayaran sewa awal yang menunggu verifikasi.
    prisma.paymentTransaction.findMany({
      where: {
        type: "INITIAL_RENT",
        status: "PENDING_VERIFICATION",
        room: { status: "LOCKED" },
      },
      select: {
        submittedAt: true,
        room: { select: { id: true, roomNumber: true } },
      },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.lease.count({ where: { status: "ACTIVE" } }),
    prisma.identityDocument.groupBy({
      by: ["status"],
      where: {
        isCurrent: true,
        status: { in: ["PENDING_VERIFICATION", "NEEDS_REVISION"] },
      },
      _count: { _all: true },
    }),
    prisma.paymentTransaction.findMany({
      where: { status: "PENDING_VERIFICATION" },
      select: { submittedAt: true },
    }),
    prisma.refundRequest.findMany({
      where: { status: { in: ["PENDING_REVIEW", "UNDER_REVIEW"] } },
      select: { submittedAt: true },
    }),
    prisma.serviceBill.groupBy({
      by: ["status"],
      where: { status: { in: ["UNPAID", "OVERDUE"] } },
      _count: { _all: true },
    }),
    prisma.complaint.groupBy({
      by: ["status"],
      where: { status: { not: "RESOLVED" } },
      _count: { _all: true },
    }),
    prisma.lease.findMany({
      where: {
        status: "ACTIVE",
        endDate: { gte: toDbDate(today), lte: soonLimit },
      },
      orderBy: { endDate: "asc" },
      select: {
        id: true,
        endDate: true,
        user: { select: { id: true, name: true } },
        room: { select: { id: true, roomNumber: true } },
      },
    }),
    prisma.room.findMany({
      where: { status: "OCCUPIED", leases: { none: { status: "ACTIVE" } } },
      select: {
        id: true,
        roomNumber: true,
        leases: {
          where: { status: "ENDED" },
          orderBy: { endDate: "desc" },
          take: 1,
          select: { id: true, endDate: true },
        },
      },
      orderBy: { roomNumber: "asc" },
    }),
    prisma.paymentTransaction.findMany({
      where: {
        status: "APPROVED",
        decidedAt: { gte: month.start, lt: month.end },
      },
      select: { type: true, amount: true },
    }),
  ]);

  const counts = Object.fromEntries(ROOM_STATUSES.map((s) => [s, 0]));
  for (const g of roomGroups) counts[g.status] = g._count._all;

  const groupCount = (groups, key) =>
    groups.find((g) => g.status === key)?._count._all ?? 0;

  const byType = {};
  let totalAmount = 0;
  for (const p of monthPayments) {
    byType[p.type] ??= { count: 0, amount: 0 };
    byType[p.type].count += 1;
    byType[p.type].amount += p.amount;
    totalAmount += p.amount;
  }

  return {
    rooms: {
      ...counts,
      lockedRooms: lockedPayments.map((p) => ({
        id: p.room.id,
        roomNumber: p.room.roomNumber,
        lockedSince: p.submittedAt,
        lockedHours: Math.floor((now - p.submittedAt.getTime()) / HOUR_MS),
      })),
    },
    activeTenants,
    identityQueue: {
      pendingVerification: groupCount(identityGroups, "PENDING_VERIFICATION"),
      needsRevision: groupCount(identityGroups, "NEEDS_REVISION"),
    },
    paymentQueue: {
      total: pendingPayments.length,
      overdueReview: pendingPayments.filter(
        (p) => now - p.submittedAt.getTime() > PAYMENT_OVERDUE_MS,
      ).length,
    },
    refundQueue: {
      total: openRefunds.length,
      overdueReview: openRefunds.filter(
        (r) => now - r.submittedAt.getTime() > REFUND_OVERDUE_MS,
      ).length,
    },
    bills: {
      unpaid: groupCount(billGroups, "UNPAID"),
      overdue: groupCount(billGroups, "OVERDUE"),
    },
    complaints: {
      unresolved: complaintGroups.reduce((n, g) => n + g._count._all, 0),
      submitted: groupCount(complaintGroups, "SUBMITTED"),
      inProgress: groupCount(complaintGroups, "IN_PROGRESS"),
    },
    leasesEndingSoon: endingLeases.map((l) => ({
      id: l.id,
      user: l.user,
      room: l.room,
      endDate: fromDbDate(l.endDate),
      daysLeft: diffDays(today, l.endDate),
    })),
    roomsAwaitingAction: occupiedRooms.map((r) => ({
      id: r.id,
      roomNumber: r.roomNumber,
      lastLeaseId: r.leases[0]?.id ?? null,
      lastLeaseEndDate: r.leases[0] ? fromDbDate(r.leases[0].endDate) : null,
    })),
    transactionSummary: {
      period: month.label,
      approvedCount: monthPayments.length,
      approvedAmount: totalAmount,
      byType,
    },
  };
}



