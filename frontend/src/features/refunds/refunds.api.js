import { apiClient } from '@/services/apiClient';

export async function createRefund({
  paymentTransactionId,
  reason,
  destinationType,
  destinationNumber,
  destinationAccountName,
}) {
  const { data } = await apiClient.post('/refunds', {
    paymentTransactionId,
    reason,
    destinationType,
    destinationNumber,
    destinationAccountName,
  });
  return data?.data;
}

export async function listMyRefunds(params = {}) {
  const { data } = await apiClient.get('/refunds/me', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

// ---------- Admin ----------

export async function listAdminRefunds(params = {}) {
  const { data } = await apiClient.get('/admin/refunds', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function getAdminRefundDetail(id) {
  const { data } = await apiClient.get(`/admin/refunds/${id}`);
  return data?.data;
}

export async function updateAdminRefundStatus(id, { status, decisionReason }) {
  const body = { status };
  if (decisionReason) body.decisionReason = decisionReason;
  const { data } = await apiClient.patch(`/admin/refunds/${id}/status`, body);
  return data?.data;
}
