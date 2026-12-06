import { apiClient } from '@/services/apiClient';

export async function getMyLeases() {
  const { data } = await apiClient.get('/leases/me');
  return data?.data;
}

export async function listAdminLeases(params = {}) {
  const { data } = await apiClient.get('/admin/leases', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function createManualLease({ userId, roomId, startDate, endDate }) {
  const { data } = await apiClient.post('/admin/leases/manual', {
    userId,
    roomId,
    startDate,
    endDate,
  });
  return data?.data;
}
