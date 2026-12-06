import { apiClient } from './apiClient.js';

export async function fetchPrivateFileBlob(category, filename) {
  const response = await apiClient.get(`/files/${category}/${filename}`, {
    responseType: 'blob',
  });
  return {
    blob: response.data,
    contentType: response.headers['content-type'] || 'application/octet-stream',
  };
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
