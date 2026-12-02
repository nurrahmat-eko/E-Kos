import { z } from "zod";

// Batas dari SRS-2.2: nama tipe dan nomor kamar wajib dan unik, monthlyPrice integer > 0,
// discountPercent 0-100, durasi diskon 6 atau 12, peraturan wajib.
// SRS tidak menetapkan panjang maksimal teks. Batas atas di bawah ini hanya penjaga
// ukuran masukan, bukan aturan bisnis.
const MAX_NAME = 100;
const MAX_ROOM_NUMBER = 50;
const MAX_DESCRIPTION = 2000;
const MAX_FACILITY = 100;
const MAX_FACILITIES = 50;
const MAX_HOUSE_RULE = 20000;

// Total 12 bulan harus muat di kolom Int PostgreSQL (2.147.483.647) saat dikunci
// pada PaymentTransaction.amount.
export const MAX_MONTHLY_PRICE = Math.floor(2_147_483_647 / 12);

const uuid = (label) => z.uuid({ error: `${label} tidak valid.` });

export const idParamsSchema = z.object({ id: uuid("ID") });
export const roomTypeIdParamsSchema = z.object({
  roomTypeId: uuid("ID tipe kamar"),
});

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

// ---------- Publik ----------

export const publicRoomsQuerySchema = z.object({
  status: z.enum(["AVAILABLE", "LOCKED", "OCCUPIED", "MAINTENANCE"]).optional(),
  roomTypeId: uuid("ID tipe kamar").optional(),
  ...pagination,
});

// ---------- Tipe kamar ----------

const roomTypeName = z
  .string()
  .trim()
  .min(1, { error: "Nama tipe kamar wajib diisi." })
  .max(MAX_NAME);
const description = z.string().trim().max(MAX_DESCRIPTION).nullable();
const facilities = z
  .array(z.string().trim().min(1).max(MAX_FACILITY))
  .max(MAX_FACILITIES)
  .transform((list) => [...new Set(list)]);

export const listRoomTypesQuerySchema = z.object(pagination);

export const createRoomTypeSchema = z.object({
  name: roomTypeName,
  description: description.optional(),
  facilities: facilities.default([]),
});

export const updateRoomTypeSchema = z
  .object({
    name: roomTypeName.optional(),
    description: description.optional(),
    facilities: facilities.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    error: "Minimal satu field harus diubah.",
  });

// ---------- Kamar (JSON atau multipart, semua nilai multipart berupa string) ----------

const roomNumber = z
  .string()
  .trim()
  .min(1, { error: "Nomor kamar wajib diisi." })
  .max(MAX_ROOM_NUMBER);

// Status manual hanya AVAILABLE atau MAINTENANCE (SRS-2.2). LOCKED dan OCCUPIED diatur sistem.
const manualRoomStatus = z.enum(["AVAILABLE", "MAINTENANCE"], {
  error:
    "Status kamar hanya dapat diubah manual ke AVAILABLE atau MAINTENANCE.",
});

export const createRoomSchema = z.object({
  roomTypeId: uuid("ID tipe kamar"),
  roomNumber,
});

export const updateRoomSchema = z.object({
  roomTypeId: uuid("ID tipe kamar").optional(),
  roomNumber: roomNumber.optional(),
  status: manualRoomStatus.optional(),
});

// ---------- Harga, diskon, peraturan ----------

export const pricingSchema = z.object({
  monthlyPrice: z
    .number({ error: "Harga bulanan harus berupa angka." })
    .int({ error: "Harga bulanan harus bilangan bulat." })
    .positive({ error: "Harga bulanan harus lebih dari 0." })
    .max(MAX_MONTHLY_PRICE, {
      error: `Harga bulanan maksimal ${MAX_MONTHLY_PRICE}.`,
    }),
});

const discountPercent = z
  .number({ error: "Persentase diskon harus berupa angka." })
  .min(0, { error: "Diskon minimal 0%." })
  .max(100, { error: "Diskon maksimal 100%." })
  // Kolom Decimal(5,2): maksimal dua angka di belakang koma.
  .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, {
    error: "Diskon maksimal dua angka di belakang koma.",
  });

export const discountsSchema = z.object({
  discounts: z
    .array(
      z.object({
        durationMonths: z.union([z.literal(6), z.literal(12)], {
          error: "Durasi diskon hanya 6 atau 12 bulan.",
        }),
        discountPercent,
      }),
    )
    .min(1)
    .max(2)
    .refine(
      (list) => new Set(list.map((d) => d.durationMonths)).size === list.length,
      {
        error: "Durasi diskon tidak boleh ganda.",
      },
    ),
});

export const houseRuleSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, { error: "Teks peraturan wajib diisi." })
    .max(MAX_HOUSE_RULE),
});
