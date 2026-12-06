import { apiClient } from '@/services/apiClient';

export async function listAdminAuditLogs(params = {}) {
  const { data } = await apiClient.get('/admin/audit-logs', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}
