export function extractApiError(error) {
  const payload = error?.response?.data?.error;
  if (payload) {
    return {
      status: error.response.status,
      code: payload.code || 'API_ERROR',
      message: payload.message || 'Terjadi kesalahan pada permintaan.',
      details: Array.isArray(payload.details) ? payload.details : [],
    };
  }

  if (error?.code === 'ERR_NETWORK') {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Tidak dapat terhubung ke server E-Kos. Pastikan backend berjalan.',
      details: [],
    };
  }

  return {
    status: error?.response?.status || 500,
    code: 'UNKNOWN_ERROR',
    message: error?.message || 'Terjadi kesalahan yang tidak diketahui.',
    details: [],
  };
}
