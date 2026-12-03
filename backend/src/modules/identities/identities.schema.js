import { z } from "zod";

// Batas dari SRS-3.1: fullName 2-100 karakter, idNumber alfanumerik 6-32 karakter,
// phoneNumber berformat telepon valid (SRS tidak menetapkan angka).
// Format telepon: 8-15 digit (batas E.164), boleh diawali "+", spasi dan tanda hubung diabaikan.
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;
const ID_NUMBER_PATTERN = /^[A-Za-z0-9]{6,32}$/;

export const uploadIdentitySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, { error: "Nama lengkap minimal 2 karakter." })
    .max(100, { error: "Nama lengkap maksimal 100 karakter." }),
  phoneNumber: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .refine((value) => PHONE_PATTERN.test(value), {
      error: "Format nomor telepon tidak valid.",
    }),
  // Huruf besar agar pencocokan nomor identitas antar akun (BR-11) tidak lolos karena beda huruf.
  idNumber: z
    .string()
    .trim()
    .refine((value) => ID_NUMBER_PATTERN.test(value), {
      error: "Nomor identitas harus alfanumerik 6 sampai 32 karakter.",
    })
    .transform((value) => value.toUpperCase()),
});

export const listIdentitiesQuerySchema = z.object({
  status: z
    .enum([
      "PENDING_VERIFICATION",
      "NEEDS_REVISION",
      "APPROVED",
      "REJECTED_FINAL",
    ])
    .default("PENDING_VERIFICATION"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const identityIdParamsSchema = z.object({
  id: z.uuid({ error: "ID identitas tidak valid." }),
});

const optionalText = z.string().trim().max(1000);

export const decisionSchema = z
  .object({
    status: z.enum(["APPROVED", "NEEDS_REVISION", "REJECTED_FINAL"], {
      error:
        "Status keputusan harus APPROVED, NEEDS_REVISION, atau REJECTED_FINAL.",
    }),
    reason: optionalText.optional(),
    fixInstruction: optionalText.optional(),
  })
  .superRefine((data, ctx) => {
    const require = (field, message) => {
      if (!data[field])
        ctx.addIssue({ code: "custom", path: [field], message });
    };
    if (data.status === "NEEDS_REVISION") {
      require("reason", "Alasan wajib diisi untuk status Perlu Perbaikan.");
      require("fixInstruction", "Instruksi perbaikan wajib diisi untuk status Perlu Perbaikan.");
    }
    if (data.status === "REJECTED_FINAL") {
      require("reason", "Alasan wajib diisi untuk status Ditolak Final.");
    }
  });
