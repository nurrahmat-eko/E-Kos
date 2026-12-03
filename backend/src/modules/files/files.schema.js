import { z } from "zod";
import { PRIVATE_CATEGORIES } from "../../utils/file.util.js";

// Nama berkas hanya `<uuid>.<jpg|png|pdf>` (SDD 3.3), sehingga path traversal tidak mungkin lolos.
const FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|pdf)$/;

export const fileParamsSchema = z.object({
  category: z.enum(PRIVATE_CATEGORIES, {
    error: "Kategori berkas tidak dikenal.",
  }),
  filename: z
    .string()
    .regex(FILENAME_PATTERN, { error: "Nama berkas tidak valid." }),
});
