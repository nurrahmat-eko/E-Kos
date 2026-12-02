import { z } from "zod";

export const userIdParamsSchema = z.object({
  id: z.uuid({ error: "ID pengguna tidak valid." }),
});

export const listUsersQuerySchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  role: z.enum(["ADMIN", "USER"]).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateStatusBodySchema = z.object({
  status: z.enum(["ACTIVE", "INACTIVE"], {
    error: "Status harus ACTIVE atau INACTIVE.",
  }),
});
