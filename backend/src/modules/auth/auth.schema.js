import { z } from "zod";

// Batas mengikuti SRS-1.1 dan SRS-1.2. Batas atas password 72 karakter adalah
// batas masukan bcrypt (lebih dari itu dipotong diam-diam), bukan angka SRS.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Format email tidak valid." }));

const newPassword = z
  .string()
  .min(8, { error: "Password minimal 8 karakter." })
  .max(72, { error: "Password maksimal 72 karakter." });

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Nama minimal 2 karakter." })
    .max(100, { error: "Nama maksimal 100 karakter." }),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Password wajib diisi." }).max(72),
});

export const changePasswordSchema = z
  .object({
    newPassword,
    confirmPassword: z
      .string()
      .min(1, { error: "Konfirmasi password wajib diisi." }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "Konfirmasi password tidak cocok.",
  });
