import { apiClient } from './apiClient.js';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

/**
 * Mengubah URL relatif foto kamar dari backend ("/storage/rooms/xxx.jpg")
 * menjadi URL lengkap ke origin backend.
 */
export function resolvePublicFileUrl(fileUrl) {
  if (!fileUrl) return null;
  if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
  return `${BACKEND_ORIGIN}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;
}

/**
 * Mengambil berkas privat dari endpoint terautentikasi backend.
 * Menerima `fileUrl` (mis. "/api/v1/files/identities/uuid.jpg") atau `(category, filename)`.
 */
export async function fetchPrivateFileBlob(fileUrlOrCategory, maybeFilename) {
  let endpoint;
  if (maybeFilename) {
    endpoint = `/files/${fileUrlOrCategory}/${maybeFilename}`;
  } else {
    endpoint = String(fileUrlOrCategory || '').replace(/^\/api\/v1/, '');
  }

  const response = await apiClient.get(endpoint, {
    responseType: 'blob',
  });
  return {
    blob: response.data,
    contentType: response.headers['content-type'] || 'application/octet-stream',
  };
}

export async function downloadReceiptPdf(paymentId, fallbackName = 'bukti-transaksi.pdf') {
  const response = await apiClient.get(`/payments/${paymentId}/receipt`, {
    params: { format: 'pdf' },
    responseType: 'blob',
  });
  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackName;

  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadReportExport(params) {
  const response = await apiClient.get('/admin/reports/export', {
    params,
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const ext = params.format === 'pdf' ? 'pdf' : 'csv';
  const filename = match?.[1] || `laporan-ekos-${params.reportType || 'all'}.${ext}`;

  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
