import { z } from "zod";

export const idParamsSchema = z.object({
  id: z.uuid({ error: "ID tidak valid." }),
});

export const listNotificationsQuerySchema = z.object({
  isRead: z
    .enum(["true", "false"], { error: "isRead harus true atau false." })
    .transform((v) => v === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
