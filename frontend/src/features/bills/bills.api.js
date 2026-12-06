import { apiClient } from '@/services/apiClient';

export async function listMyBills(params = {}) {
  const { data } = await apiClient.get('/bills/me', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

// ---------- Admin ----------

export async function listAdminServices(params = { page: 1, limit: 100 }) {
  const { data } = await apiClient.get('/admin/services', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function createAdminService(body) {
  const { data } = await apiClient.post('/admin/services', body);
  return data?.data;
}

export async function updateAdminService(id, body) {
  const { data } = await apiClient.patch(`/admin/services/${id}`, body);
  return data?.data;
}

export async function listAdminBills(params = {}) {
  const { data } = await apiClient.get('/admin/bills', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function createAdminBill({
  userId,
  additionalServiceId,
  periodLabel,
  amount,
  dueDate,
}) {
  const { data } = await apiClient.post('/admin/bills', {
    userId,
    additionalServiceId,
    periodLabel,
    amount: Number(amount),
    dueDate,
  });
  return data?.data;
}

export async function cancelAdminBill(id, cancelReason) {
  const { data } = await apiClient.patch(`/admin/bills/${id}/cancel`, {
    cancelReason,
  });
  return data?.data;
}
