import { z } from "zod";

// SRS-4.1, SRS-4.2, SRS-4.4. Field multipart dikirim sebagai string lalu di-coerce (Kontrak 4.1).
export const REJECTION_REASONS = [
  "Bukti tidak terbaca",
  "Nominal tidak sesuai",
  "Bukti tidak valid",
];

const durationMonths = z.coerce
  .number({ error: "Durasi sewa harus berupa angka." })
  .int()
  .refine((v) => [1, 6, 12].includes(v), {
    error: "Durasi sewa hanya 1, 6, atau 12 bulan.",
  });

// Nilai selain true/"true" diteruskan sebagai false agar service melempar
// RULE_NOT_ACKNOWLEDGED (Kontrak 4.3), bukan VALIDATION_ERROR.
const ruleAcknowledged = z.preprocess(
  (v) => v === true || v === "true",
  z.boolean(),
);

const paymentMethod = z.enum(["TRANSFER_BANK", "EWALLET"], {
  error: "Metode pembayaran harus TRANSFER_BANK atau EWALLET.",
});

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
const paymentType = z.enum(["INITIAL_RENT", "RENEWAL", "SERVICE_BILL"]);
const paymentStatus = z.enum([
  "PENDING_VERIFICATION",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export const initialRentSchema = z.object({
  roomId: z.uuid({ error: "ID kamar tidak valid." }),
  durationMonths,
  ruleAcknowledged,
  paymentMethod,
});

export const renewalSchema = z.object({
  durationMonths,
  ruleAcknowledged,
  paymentMethod,
});

export const serviceBillPaymentSchema = z.object({ paymentMethod });

export const billIdParamsSchema = z.object({
  billId: z.uuid({ error: "ID tagihan tidak valid." }),
});

export const paymentIdParamsSchema = z.object({
  id: z.uuid({ error: "ID transaksi tidak valid." }),
});

export const listPaymentsQuerySchema = z.object({
  type: paymentType.optional(),
  status: paymentStatus.optional(),
  ...pagination,
});

export const receiptQuerySchema = z.object({
  format: z.enum(["json", "pdf"]).default("json"),
});

export const decisionSchema = z
  .object({
    status: z.enum(["APPROVED", "REJECTED"], {
      error: "Status keputusan harus APPROVED atau REJECTED.",
    }),
    rejectionReason: z
      .enum(REJECTION_REASONS, {
        error: `Alasan penolakan harus salah satu: ${REJECTION_REASONS.join(", ")}.`,
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === "REJECTED" && !data.rejectionReason) {
      ctx.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "Alasan penolakan wajib diisi.",
      });
    }
  })
  .transform((data) =>
    data.status === "APPROVED" ? { status: "APPROVED" } : data,
  );
