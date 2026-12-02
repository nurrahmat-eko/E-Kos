import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError.js';
import { logger } from '../config/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Endpoint tidak ditemukan.', details: [] },
  });
}

// Express mengenali error handler dari jumlah argumennya (harus 4).
export function errorHandler(err, req, res, next) {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Terjadi kesalahan pada server.';
  let details = [];

  if (err instanceof AppError) {
    ({ statusCode: status, code, message, details } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Data yang dikirim tidak valid.';
    details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err instanceof multer.MulterError) {
    status = 400;
    code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'INVALID_FILE';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran berkas maksimal 5 MB.'
        : 'Unggahan berkas gagal.';
  } else if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
    status = 400;
    code = 'VALIDATION_ERROR';
    message = 'Body permintaan tidak valid.';
  } else if (err?.code === 'P2002') {
    status = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'Data sudah ada atau bentrok dengan data lain.';
  } else if (err?.code === 'P2025') {
    status = 404;
    code = 'NOT_FOUND';
    message = 'Data tidak ditemukan.';
  }

  if (status >= 500) {
    (req.log ?? logger).error({ err }, 'Unhandled error');
  }

  res.status(status).json({ success: false, error: { code, message, details } });
}
