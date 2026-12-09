import { apiClient } from '@/services/apiClient';

export async function getAdminDashboard() {
  const { data } = await apiClient.get('/admin/dashboard');
  return data?.data;
}

export async function getAdminReports(params) {
  const { data } = await apiClient.get('/admin/reports', { params });
  return data?.data ?? [];
}
