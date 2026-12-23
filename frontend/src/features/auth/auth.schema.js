import { z } from 'zod';

const emailField = z
  .string()
  .trim()
  .min(1, 'Email wajib diisi.')
  .email('Format email tidak valid.');

const newPasswordField = z
  .string()
  .min(8, 'Password minimal 8 karakter.')
  .max(72, 'Password maksimal 72 karakter.');

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, 'Password wajib diisi.')
    .max(72, 'Password maksimal 72 karakter.'),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(100, 'Nama maksimal 100 karakter.'),
  email: emailField,
  password: newPasswordField,
});

export const changePasswordSchema = z
  .object({
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi password tidak cocok.',
  });

/**
 * Memetakan error.details dari respons 400 backend ke React Hook Form setError.
 */
export function applyFieldErrors(apiError, setError, allowedFields) {
  const details = Array.isArray(apiError?.details) ? apiError.details : [];
  let applied = false;

  for (const item of details) {
    const field = Array.isArray(item.path) ? item.path[0] : item.path;
    if (field && item.message && allowedFields.includes(field)) {
      setError(field, { type: 'server', message: item.message });
      applied = true;
    }
  }

  return applied;
}
