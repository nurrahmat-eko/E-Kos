import { z } from "zod";

// SRS-8.1: nominal integer > 0 (Rupiah). SRS tidak menetapkan panjang teks; batas atas di bawah
// ini hanya penjaga ukuran. Batas nominal menjaga nilai tetap muat di kolom Int PostgreSQL.
const MAX_AMOUNT = 2_147_483_647;

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const rupiah = (label) =>
  z
    .number({ error: `${label} harus berupa angka.` })
    .int({ error: `${label} harus bilangan bulat.` })
    .positive({ error: `${label} harus lebih dari 0.` })
    .max(MAX_AMOUNT, { error: `${label} terlalu besar.` });

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Format tanggal harus yyyy-MM-dd." })
  .refine(
    (value) => {
      const [y, m, d] = value.split("-").map(Number);
      const probe = new Date(Date.UTC(y, m - 1, d));
      return (
        probe.getUTCFullYear() === y &&
        probe.getUTCMonth() === m - 1 &&
        probe.getUTCDate() === d
      );
    },
    { error: "Tanggal tidak valid." },
  );

const serviceName = z
  .string()
  .trim()
  .min(1, { error: "Nama layanan wajib diisi." })
  .max(100);
const billingCycle = z
  .string()
  .trim()
  .min(1, { error: "Siklus tagihan wajib diisi." })
  .max(50);

export const idParamsSchema = z.object({
  id: z.uuid({ error: "ID tidak valid." }),
});

export const listServicesQuerySchema = z.object({
  isActive: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  ...pagination,
});

export const createServiceSchema = z.object({
  name: serviceName,
  defaultPrice: rupiah("Tarif default"),
  billingCycle,
  isMandatory: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateServiceSchema = z
  .object({
    name: serviceName.optional(),
    defaultPrice: rupiah("Tarif default").optional(),
    billingCycle: billingCycle.optional(),
    isMandatory: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    error: "Minimal satu field harus diubah.",
  });

export const createBillSchema = z.object({
  userId: z.uuid({ error: "ID pengguna tidak valid." }),
  additionalServiceId: z.uuid({ error: "ID layanan tidak valid." }),
  periodLabel: z
    .string()
    .trim()
    .min(1, { error: "Periode wajib diisi." })
    .max(100),
  amount: rupiah("Nominal tagihan"),
  dueDate: dateString,
});

export const listBillsQuerySchema = z.object({
  status: z
    .enum(["UNPAID", "OVERDUE", "PENDING_VERIFICATION", "PAID", "CANCELLED"])
    .optional(),
  userId: z.uuid({ error: "ID pengguna tidak valid." }).optional(),
  ...pagination,
});

export const myBillsQuerySchema = z.object({
  status: z
    .enum(["UNPAID", "OVERDUE", "PENDING_VERIFICATION", "PAID", "CANCELLED"])
    .optional(),
  ...pagination,
});

export const cancelBillSchema = z.object({
  cancelReason: z
    .string()
    .trim()
    .min(1, { error: "Alasan pembatalan wajib diisi." })
    .max(1000),
});
