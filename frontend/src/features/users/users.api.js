import { apiClient } from '@/services/apiClient';

export async function listAdminUsers(params = {}) {
  const { data } = await apiClient.get('/admin/users', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function resetUserPassword(id) {
  const { data } = await apiClient.post(`/admin/users/${id}/reset-password`);
  return data?.data;
}

export async function updateUserStatus(id, status) {
  const { data } = await apiClient.patch(`/admin/users/${id}/status`, { status });
  return data?.data;
}
