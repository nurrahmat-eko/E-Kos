export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_DOCUMENT_MIMES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
];

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png'];

export function validateUploadFile(file, { allowPdf = true } = {}) {
  if (!file) {
    return { valid: false, error: 'Berkas wajib dipilih.' };
  }

  const allowed = allowPdf ? ALLOWED_DOCUMENT_MIMES : ALLOWED_IMAGE_MIMES;
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: allowPdf
        ? 'Format berkas harus JPG, PNG, atau PDF.'
        : 'Format berkas harus JPG atau PNG.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran berkas maksimal 5 MB.',
    };
  }

  return { valid: true, error: null };
}
