import { z } from "zod";

// SRS Modul 9: title 5-120 karakter, description wajib. SRS tidak menetapkan batas atas
// description dan note; batas di bawah ini hanya penjaga ukuran.
const MAX_TEXT = 5000;

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const complaintStatus = z.enum(["SUBMITTED", "IN_PROGRESS", "RESOLVED"]);

export const idParamsSchema = z.object({
  id: z.uuid({ error: "ID tidak valid." }),
});

export const createComplaintSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, { error: "Judul minimal 5 karakter." })
    .max(120, { error: "Judul maksimal 120 karakter." }),
  description: z
    .string()
    .trim()
    .min(1, { error: "Deskripsi wajib diisi." })
    .max(MAX_TEXT, { error: "Deskripsi terlalu panjang." }),
});

export const listMyComplaintsQuerySchema = z.object({ ...pagination });

export const listAdminComplaintsQuerySchema = z.object({
  status: complaintStatus.optional(),
  ...pagination,
});

// isInternal dikirim sebagai JSON boolean. Tanpa isInternal, catatan terlihat penyewa
// (default kolom is_internal = false).
export const updateComplaintSchema = z
  .object({
    status: complaintStatus.optional(),
    note: z
      .string()
      .trim()
      .min(1, { error: "Catatan tidak boleh kosong." })
      .max(MAX_TEXT, { error: "Catatan terlalu panjang." })
      .optional(),
    isInternal: z.boolean({ error: "isInternal harus boolean." }).optional(),
  })
  .refine((v) => v.status !== undefined || v.note !== undefined, {
    error: "Isi status atau catatan.",
  })
  .refine((v) => v.isInternal === undefined || v.note !== undefined, {
    error: "isInternal hanya berlaku bersama catatan.",
    path: ["isInternal"],
  });
