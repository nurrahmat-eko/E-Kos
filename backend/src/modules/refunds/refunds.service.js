import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import {
    calculateEndDate,
    fromDbDate,
    todayWIB,
    toDbDate,
} from "../../utils/date.util.js";
import { maskDestinationNumber } from "../../utils/mask.util.js";
import { recordAudit } from "../audit/audit.service.js";
import { createNotification } from "../notifications/notifications.service.js";

const HOUR_MS = 60 * 60 * 1000;
const RESUBMIT_WINDOW_MS = 24 * HOUR_MS;
const OVERDUE_REVIEW_MS = 48 * HOUR_MS;
const OPEN_STATUSES = ["PENDING_REVIEW", "UNDER_REVIEW"];
const PROCESSED_STATUSES = ["APPROVED", "COMPLETED"];
const TX_OPTIONS = { timeout: 15000, maxWait: 10000 };

// Tabel transisi Refund PRD 7.2 (pelaku Admin).
const ADMIN_TRANSITIONS = {
    PENDING_REVIEW: ["UNDER_REVIEW", "APPROVED", "REJECTED"],
    UNDER_REVIEW: ["APPROVED", "REJECTED"],
    APPROVED: ["COMPLETED"],
};

const ERR = {
    notAllowed: (message) => new AppError(409, "REFUND_NOT_ALLOWED", message),
    activeExists: () =>
        new AppError(
            409,
            "REFUND_ACTIVE_EXISTS",
            "Masih ada pengajuan refund atas transaksi ini yang sedang diproses.",
        ),
    alreadyProcessed: () =>
        new AppError(
            409,
            "REFUND_ALREADY_PROCESSED",
            "Refund atas transaksi ini sudah disetujui atau selesai diproses.",
        ),
    limitReached: () =>
        new AppError(
            409,
            "REFUND_LIMIT_REACHED",
            "Batas pengajuan ulang refund untuk transaksi ini telah habis.",
        ),
    windowClosed: (message) => new AppError(409, "REFUND_WINDOW_CLOSED", message),
    notFound: () => new AppError(404, "NOT_FOUND", "Refund tidak ditemukan."),
};

// ---------- Serialisasi ----------

function serializeRefund(refund, { full = false } = {}) {
    const now = Date.now();
    return {
        id: refund.id,
        paymentTransactionId: refund.paymentTransactionId,
        transactionCode: refund.paymentTransaction?.transactionCode ?? null,
        paymentType: refund.paymentTransaction?.type ?? null,
        attemptNumber: refund.attemptNumber,
        reason: refund.reason,
        destinationType: refund.destinationType,
        // Nomor tujuan lengkap hanya untuk layar pemrosesan detail admin (NFR-02).
        destinationNumber: full
            ? refund.destinationNumber
            : maskDestinationNumber(refund.destinationNumber),
        destinationAccountName: refund.destinationAccountName,
        amount: refund.amount,
        status: refund.status,
        decisionReason: refund.decisionReason,
        submittedAt: refund.submittedAt,
        decidedAt: refund.decidedAt,
        completedAt: refund.completedAt,
        // BR-14: ditandai "Terlambat ditinjau" jika menunggu lebih dari 48 jam. Dihitung saat query.
        isOverdueReview:
            OPEN_STATUSES.includes(refund.status) &&
            now - refund.submittedAt.getTime() > OVERDUE_REVIEW_MS,
    };
}

const paymentSelect = {
    select: { transactionCode: true, type: true, leaseId: true },
};

// ---------- Pengajuan ----------

export async function submitRefund(userId, activeLease, input) {
    return prisma.$transaction(async (tx) => {
        // Kunci baris sewa lebih dulu: perpanjangan mengunci baris yang sama, sehingga
        // blokir dua arah refund dan perpanjangan bebas race (BR-14, BR-18).
        const [locked] =
            await tx.$queryRaw`SELECT id FROM leases WHERE id = ${activeLease.id} FOR UPDATE`;
        const lease = locked
            ? await tx.lease.findUnique({ where: { id: activeLease.id } })
            : null;
        if (!lease || lease.status !== "ACTIVE") {
            throw new AppError(
                403,
                "NOT_ACTIVE_TENANT",
                "Fitur ini hanya untuk penyewa dengan sewa aktif.",
            );
        }

        // 1. Kepemilikan dan jenis transaksi.
        const payment = await tx.paymentTransaction.findUnique({
            where: { id: input.paymentTransactionId },
        });
        if (!payment || payment.userId !== userId || payment.leaseId !== lease.id) {
            throw ERR.notAllowed(
                "Transaksi tidak ditemukan atau bukan milik sewa aktif Anda.",
            );
        }
        if (
            payment.status !== "APPROVED" ||
            !["INITIAL_RENT", "RENEWAL"].includes(payment.type)
        ) {
            throw ERR.notAllowed(
                "Hanya pembayaran sewa awal atau perpanjangan yang sudah disetujui yang dapat di-refund.",
            );
        }

        // Perpanjangan berstatus APPROVED tetap dihitung walau sudah di-refund (PRD BR-14, SRS-7.1).

        if (payment.type === "INITIAL_RENT") {
            const blocking = await tx.paymentTransaction.count({
                where: {
                    leaseId: lease.id,
                    type: "RENEWAL",
                    status: { in: ["APPROVED", "PENDING_VERIFICATION"] },
                },
            });
            if (blocking > 0) {
                throw ERR.notAllowed(
                    "Refund sewa awal tidak dapat diajukan karena sudah ada perpanjangan atas sewa ini.",
                );
            }
        } else {
            // Perpanjangan yang masih menunggu verifikasi lebih baru daripada yang disetujui,
            // sehingga perpanjangan yang disetujui bukan lagi yang terbaru.
            const pendingRenewal = await tx.paymentTransaction.count({
                where: {
                    leaseId: lease.id,
                    type: "RENEWAL",
                    status: "PENDING_VERIFICATION",
                },
            });
            if (pendingRenewal > 0) {
                throw ERR.notAllowed(
                    "Refund perpanjangan tidak dapat diajukan karena ada perpanjangan yang menunggu verifikasi.",
                );
            }
            const latest = await tx.paymentTransaction.findFirst({
                where: {
                    leaseId: lease.id,
                    type: "RENEWAL",
                    status: "APPROVED",
                },
                orderBy: [{ decidedAt: "desc" }, { submittedAt: "desc" }],
                select: { id: true },
            });
            if (latest?.id !== payment.id) {
                throw ERR.notAllowed(
                    "Hanya perpanjangan terbaru yang dapat di-refund.",
                );
            }
        }

        // 2-4. Riwayat pengajuan atas transaksi ini.
        const previous = await tx.refundRequest.findMany({
            where: { paymentTransactionId: payment.id },
            orderBy: { attemptNumber: "asc" },
        });
        if (previous.some((r) => OPEN_STATUSES.includes(r.status)))
            throw ERR.activeExists();
        if (previous.some((r) => PROCESSED_STATUSES.includes(r.status)))
            throw ERR.alreadyProcessed();
        if (previous.length >= 2) throw ERR.limitReached();

        // 5. Jendela waktu.
        const now = new Date();
        const attemptNumber = previous.length + 1;
        if (attemptNumber === 1) {
            if (
                !payment.decidedAt ||
                now.getTime() > payment.decidedAt.getTime() + RESUBMIT_WINDOW_MS
            ) {
                throw ERR.windowClosed(
                    "Refund hanya dapat diajukan paling lambat 24 jam sejak pembayaran disetujui.",
                );
            }
        } else {
            const first = previous[0];
            if (
                !first.decidedAt ||
                now.getTime() > first.decidedAt.getTime() + RESUBMIT_WINDOW_MS
            ) {
                throw ERR.windowClosed(
                    "Pengajuan ulang refund hanya dapat dilakukan paling lambat 24 jam sejak penolakan.",
                );
            }
        }

        const refund = await tx.refundRequest.create({
            data: {
                paymentTransactionId: payment.id,
                userId,
                attemptNumber,
                reason: input.reason,
                destinationType: input.destinationType,
                destinationNumber: input.destinationNumber,
                destinationAccountName: input.destinationAccountName,
                amount: payment.amount,
                status: "PENDING_REVIEW",
                submittedAt: now,
            },
        });
        // destinationNumber sengaja tidak ikut ke AuditLog (NFR-02).
        await recordAudit(tx, {
            actorId: userId,
            action: "REFUND_SUBMITTED",
            entityType: "RefundRequest",
            entityId: refund.id,
            metadata: {
                paymentTransactionId: payment.id,
                paymentType: payment.type,
                attemptNumber,
                amount: payment.amount,
                destinationType: input.destinationType,
            },
        });
        return {
            id: refund.id,
            attemptNumber,
            status: refund.status,
            amount: refund.amount,
        };
    }, TX_OPTIONS);
}

// ---------- Daftar ----------

export async function listMyRefunds(userId, { status, page, limit }) {
    const where = { userId };
    if (status) where.status = status;
    const [rows, total] = await Promise.all([
        prisma.refundRequest.findMany({
            where,
            include: { paymentTransaction: paymentSelect },
            orderBy: { submittedAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.refundRequest.count({ where }),
    ]);
    return { items: rows.map((r) => serializeRefund(r)), total };
}

export async function listAdminRefunds({ status, page, limit }) {
    const where = {};
    if (status) where.status = status;
    const [rows, total] = await Promise.all([
        prisma.refundRequest.findMany({
            where,
            include: {
                paymentTransaction: paymentSelect,
                user: { select: { id: true, name: true, email: true } },
            },
            orderBy: { submittedAt: "asc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.refundRequest.count({ where }),
    ]);
    return {
        items: rows.map((r) => ({ ...serializeRefund(r), user: r.user })),
        total,
    };
}

export async function getAdminRefund(id) {
    const refund = await prisma.refundRequest.findUnique({
        where: { id },
        include: {
            paymentTransaction: paymentSelect,
            user: { select: { id: true, name: true, email: true } },
        },
    });
    if (!refund) throw ERR.notFound();
    return {
        ...serializeRefund(refund, { full: true }),
        user: refund.user,
        leaseId: refund.paymentTransaction.leaseId,
    };
}

// ---------- Pemrosesan admin ----------

/** Efek persetujuan refund sewa awal: sewa dibatalkan, kamar kembali tersedia (SRS-7.2). */
async function applyInitialRentRefund(tx, adminId, refund, payment) {
    const lease = await lockLease(tx, payment.leaseId);
    if (lease.status === "ACTIVE") {
        await tx.lease.update({
            where: { id: lease.id },
            data: { status: "CANCELLED" },
        });
        await tx.$queryRaw`SELECT id FROM rooms WHERE id = ${lease.roomId} FOR UPDATE`;
        await tx.room.update({
            where: { id: lease.roomId },
            data: { status: "AVAILABLE" },
        });
        await recordAudit(tx, {
            actorId: adminId,
            action: "LEASE_CANCELLED",
            entityType: "Lease",
            entityId: lease.id,
            metadata: {
                reason: "INITIAL_RENT_REFUND_APPROVED",
                refundId: refund.id,
                paymentId: payment.id,
            },
        });
    }
}

/** Efek persetujuan refund perpanjangan: kurangi bulan akumulasi, hitung ulang tanggal akhir. */
async function applyRenewalRefund(tx, adminId, refund, payment) {
    const lease = await lockLease(tx, payment.leaseId);
    const renewal = await tx.leaseRenewal.findUnique({
        where: { paymentTransactionId: payment.id },
    });
    if (!renewal || renewal.isRefunded) {
        throw new AppError(
            409,
            "REFUND_NOT_ALLOWED",
            "Perpanjangan ini sudah tidak dapat di-refund.",
        );
    }

    const previousEndDate = fromDbDate(lease.endDate);
    const accumulatedMonths = Math.max(
        lease.accumulatedMonths - renewal.durationMonths,
        0,
    );
    const newEndDate = calculateEndDate(
        fromDbDate(lease.anchorDate),
        accumulatedMonths,
    );
    const hasEnded = todayWIB() > newEndDate;

    await tx.leaseRenewal.update({
        where: { id: renewal.id },
        data: { isRefunded: true },
    });
    await tx.lease.update({
        where: { id: lease.id },
        data: {
            accumulatedMonths,
            endDate: toDbDate(newEndDate),
            ...(hasEnded && lease.status === "ACTIVE" ? { status: "ENDED" } : {}),
        },
    });
    await recordAudit(tx, {
        actorId: adminId,
        action: "LEASE_RENEWED",
        entityType: "Lease",
        entityId: lease.id,
        metadata: {
            reversal: true,
            refundId: refund.id,
            paymentId: payment.id,
            durationMonths: renewal.durationMonths,
            previousEndDate,
            newEndDate,
            accumulatedMonths,
        },
    });
    if (hasEnded && lease.status === "ACTIVE") {
        await recordAudit(tx, {
            actorId: adminId,
            action: "LEASE_ENDED",
            entityType: "Lease",
            entityId: lease.id,
            metadata: {
                reason: "RENEWAL_REFUND_APPROVED",
                refundId: refund.id,
                endDate: newEndDate,
            },
        });
        await createNotification(tx, {
            userId: lease.userId,
            type: "LEASE_ENDED",
            title: "Sewa berakhir",
            message: `Refund perpanjangan disetujui dan tanggal akhir sewa kembali ke ${newEndDate}, sehingga sewa Anda berakhir.`,
            referenceId: lease.id,
        });
    }
}

async function lockLease(tx, leaseId) {
    const [locked] =
        await tx.$queryRaw`SELECT id FROM leases WHERE id = ${leaseId} FOR UPDATE`;
    const lease = locked
        ? await tx.lease.findUnique({ where: { id: leaseId } })
        : null;
    if (!lease) throw new AppError(404, "NOT_FOUND", "Sewa tidak ditemukan.");
    return lease;
}

function notificationFor(refund, nextStatus) {
    switch (nextStatus) {
        case "UNDER_REVIEW":
            return {
                title: "Refund sedang ditinjau",
                message: "Pengajuan refund Anda sedang ditinjau admin.",
            };
        case "APPROVED":
            return {
                title: "Refund disetujui",
                message:
                    "Pengajuan refund Anda disetujui. Pencatatan pengembalian akan diselesaikan admin.",
            };
        case "COMPLETED":
            return {
                title: "Refund selesai",
                message:
                    "Pencatatan simulasi pengembalian dana untuk refund Anda telah selesai.",
            };
        case "REJECTED":
            return {
                title: "Refund ditolak",
                message:
                    refund.attemptNumber === 1
                        ? `Pengajuan refund ditolak karena data tujuan tidak valid. Anda dapat mengajukan ulang satu kali dalam 24 jam sejak penolakan.`
                        : `Pengajuan ulang refund ditolak karena data tujuan tidak valid. Batas pengajuan ulang telah habis.`,
            };
        default:
            return {
                title: "Status refund berubah",
                message: "Status pengajuan refund Anda berubah.",
            };
    }
}

export async function updateRefundStatus(
    adminId,
    id,
    { status: nextStatus, decisionReason },
) {
    return prisma.$transaction(async (tx) => {
        const [locked] =
            await tx.$queryRaw`SELECT id FROM refund_requests WHERE id = ${id} FOR UPDATE`;
        if (!locked) throw ERR.notFound();
        const refund = await tx.refundRequest.findUnique({
            where: { id },
            include: { paymentTransaction: true },
        });

        if (!ADMIN_TRANSITIONS[refund.status]?.includes(nextStatus)) {
            throw new AppError(
                409,
                "INVALID_STATUS_TRANSITION",
                `Status refund tidak dapat diubah dari ${refund.status} ke ${nextStatus}.`,
            );
        }

        const now = new Date();
        const data = { status: nextStatus };
        if (nextStatus === "APPROVED" || nextStatus === "REJECTED") {
            data.decidedBy = adminId;
            data.decidedAt = now;
            data.decisionReason = decisionReason ?? null;
        }
        if (nextStatus === "COMPLETED") data.completedAt = now;

        if (nextStatus === "APPROVED") {
            const payment = refund.paymentTransaction;
            if (payment.type === "INITIAL_RENT")
                await applyInitialRentRefund(tx, adminId, refund, payment);
            else await applyRenewalRefund(tx, adminId, refund, payment);
        }

        await tx.refundRequest.update({ where: { id }, data });

        // Alasan penolakan hanya satu kategori sah: data tujuan tidak valid (BR-14). destinationNumber tidak dicatat.
        await recordAudit(tx, {
            actorId: adminId,
            action: "REFUND_STATUS_CHANGED",
            entityType: "RefundRequest",
            entityId: id,
            metadata: {
                from: refund.status,
                to: nextStatus,
                attemptNumber: refund.attemptNumber,
                paymentType: refund.paymentTransaction.type,
                ...(nextStatus === "REJECTED"
                    ? { category: "DESTINATION_DATA_INVALID", decisionReason }
                    : {}),
            },
        });
        await createNotification(tx, {
            userId: refund.userId,
            type: "REFUND_STATUS_CHANGED",
            ...notificationFor(refund, nextStatus),
            referenceId: id,
        });

        return { id, status: nextStatus };
    }, TX_OPTIONS);
}