import { apiClient } from '@/services/apiClient';

export async function listMyNotifications(params = {}) {
  const { data } = await apiClient.get('/notifications/me', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.patch(`/notifications/${id}/read`);
  return data?.data;
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.patch('/notifications/read-all');
  return data?.data;
}
