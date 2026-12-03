import { z } from "zod";

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Format tanggal harus yyyy-MM-dd." })
  .refine(
    (v) => {
      const d = new Date(`${v}T00:00:00Z`);
      return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
    },
    { error: "Tanggal tidak valid." },
  );

export const REPORT_TYPES = [
  "transactions",
  "payments",
  "refunds",
  "bills",
  "leases",
  "complaints",
];

// Nilai `status` yang sah per jenis laporan. `payments` hanya merekap yang sudah diputuskan.
const STATUS_BY_REPORT = {
  transactions: ["PENDING_VERIFICATION", "APPROVED", "REJECTED", "CANCELLED"],
  payments: ["APPROVED", "REJECTED"],
  refunds: ["PENDING_REVIEW", "UNDER_REVIEW", "APPROVED", "REJECTED", "COMPLETED"],
  bills: ["UNPAID", "OVERDUE", "PENDING_VERIFICATION", "PAID", "CANCELLED"],
  leases: ["ACTIVE", "ENDED", "CANCELLED"],
  complaints: ["SUBMITTED", "IN_PROGRESS", "RESOLVED"],
};
// Jenis laporan yang mengenal filter `type` (jenis pembayaran).
const TYPE_REPORTS = ["transactions", "payments", "refunds"];
const PAYMENT_TYPES = ["INITIAL_RENT", "RENEWAL", "SERVICE_BILL"];

const reportQueryBase = z.object({
  reportType: z.enum(REPORT_TYPES, { error: "reportType tidak dikenal." }),
  dateFrom: dateString.optional(),
  dateTo: dateString.optional(),
  type: z.enum(PAYMENT_TYPES).optional(),
  status: z.string().trim().min(1).optional(),
});

function refineReport(v, ctx) {
  if (v.dateFrom && v.dateTo && v.dateFrom > v.dateTo) {
    ctx.addIssue({
      code: "custom",
      path: ["dateTo"],
      message: "dateTo tidak boleh sebelum dateFrom.",
    });
  }
  if (v.status && !STATUS_BY_REPORT[v.reportType].includes(v.status)) {
    ctx.addIssue({
      code: "custom",
      path: ["status"],
      message: `status tidak sah untuk laporan ${v.reportType}.`,
    });
  }
  if (v.type && !TYPE_REPORTS.includes(v.reportType)) {
    ctx.addIssue({
      code: "custom",
      path: ["type"],
      message: `type tidak berlaku untuk laporan ${v.reportType}.`,
    });
  }
}

export const reportQuerySchema = reportQueryBase.superRefine(refineReport);

export const reportExportQuerySchema = reportQueryBase
  .extend({
    format: z.enum(["csv", "pdf"], { error: "format harus csv atau pdf." }),
  })
  .superRefine(refineReport);
