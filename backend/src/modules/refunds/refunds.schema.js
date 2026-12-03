import { z } from "zod";

// Batas dari SRS-7.1: reason minimal 10 karakter, destinationNumber digit 6-30,
// destinationAccountName 2-100 karakter. Batas atas reason (1000) adalah penjaga ukuran, bukan angka SRS.
const pagination = {
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
};

const REFUND_STATUSES = [
    "PENDING_REVIEW",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "COMPLETED",
];

export const createRefundSchema = z.object({
    paymentTransactionId: z.uuid({ error: "ID transaksi tidak valid." }),
    reason: z
        .string()
        .trim()
        .min(10, { error: "Alasan refund minimal 10 karakter." })
        .max(1000, { error: "Alasan refund maksimal 1000 karakter." }),
    destinationType: z.enum(["BANK", "EWALLET"], {
        error: "Jenis tujuan harus BANK atau EWALLET.",
    }),
    destinationNumber: z
        .string()
        .trim()
        .regex(/^\d{6,30}$/, {
            error: "Nomor tujuan harus berupa 6 sampai 30 digit angka.",
        }),
    destinationAccountName: z
        .string()
        .trim()
        .min(2, { error: "Nama pemilik rekening minimal 2 karakter." })
        .max(100, { error: "Nama pemilik rekening maksimal 100 karakter." }),
});

export const refundIdParamsSchema = z.object({
    id: z.uuid({ error: "ID refund tidak valid." }),
});

export const listRefundsQuerySchema = z.object({
    status: z.enum(REFUND_STATUSES).optional(),
    ...pagination,
});

export const updateRefundStatusSchema = z
    .object({
        status: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED", "COMPLETED"], {
            error: "Status harus UNDER_REVIEW, APPROVED, REJECTED, atau COMPLETED.",
        }),
        decisionReason: z.string().trim().max(1000).optional(),
    })
    .superRefine((data, ctx) => {
        if (data.status === "REJECTED" && !data.decisionReason) {
            ctx.addIssue({
                code: "custom",
                path: ["decisionReason"],
                message:
                    "Alasan penolakan wajib diisi (hanya sah untuk data tujuan tidak valid).",
            });
        }
    });