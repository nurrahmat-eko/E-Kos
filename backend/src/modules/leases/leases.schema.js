import { z } from "zod";
import { todayWIB } from "../../utils/date.util.js";

// SRS-5.1: startDate <= hari ini (WIB), endDate >= hari ini (WIB) dan >= startDate.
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

export const manualLeaseSchema = z
  .object({
    userId: z.uuid({ error: "ID pengguna tidak valid." }),
    roomId: z.uuid({ error: "ID kamar tidak valid." }),
    startDate: dateString,
    endDate: dateString,
  })
  .superRefine((data, ctx) => {
    const today = todayWIB();
    if (data.startDate > today) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Tanggal mulai tidak boleh di masa depan.",
      });
    }
    if (data.endDate < today) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Tanggal akhir tidak boleh sebelum hari ini.",
      });
    }
    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Tanggal akhir tidak boleh sebelum tanggal mulai.",
      });
    }
  });

export const listLeasesQuerySchema = z.object({
  status: z.enum(["ACTIVE", "ENDED", "CANCELLED"]).optional(),
  isManual: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  userId: z.uuid({ error: "ID pengguna tidak valid." }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
