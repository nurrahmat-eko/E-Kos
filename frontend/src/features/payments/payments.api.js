import { apiClient } from '@/services/apiClient';

export async function submitInitialRentPayment({
  roomId,
  durationMonths,
  ruleAcknowledged,
  paymentMethod,
  proofFile,
}) {
  const fd = new FormData();
  fd.append('roomId', roomId);
  fd.append('durationMonths', String(durationMonths));
  fd.append('ruleAcknowledged', String(Boolean(ruleAcknowledged)));
  fd.append('paymentMethod', paymentMethod);
  fd.append('proofFile', proofFile);
  const { data } = await apiClient.post('/payments/initial-rent', fd);
  return data?.data;
}

export async function submitRenewalPayment({
  durationMonths,
  ruleAcknowledged,
  paymentMethod,
  proofFile,
}) {
  const fd = new FormData();
  fd.append('durationMonths', String(durationMonths));
  fd.append('ruleAcknowledged', String(Boolean(ruleAcknowledged)));
  fd.append('paymentMethod', paymentMethod);
  fd.append('proofFile', proofFile);
  const { data } = await apiClient.post('/payments/renewal', fd);
  return data?.data;
}

export async function submitServiceBillPayment(billId, { paymentMethod, proofFile }) {
  const fd = new FormData();
  fd.append('paymentMethod', paymentMethod);
  fd.append('proofFile', proofFile);
  const { data } = await apiClient.post(`/payments/service-bills/${billId}`, fd);
  return data?.data;
}

export async function cancelPayment(id) {
  const { data } = await apiClient.post(`/payments/${id}/cancel`);
  return data?.data;
}

export async function listMyPayments(params = {}) {
  const { data } = await apiClient.get('/payments/me', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function getPaymentReceipt(id) {
  const { data } = await apiClient.get(`/payments/${id}/receipt`, {
    params: { format: 'json' },
  });
  return data?.data;
}

// ---------- Admin ----------

export async function listAdminPayments(params = {}) {
  const { data } = await apiClient.get('/admin/payments', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function decidePayment(id, { status, rejectionReason }) {
  const body = { status };
  if (status === 'REJECTED' && rejectionReason) {
    body.rejectionReason = rejectionReason;
  }
  const { data } = await apiClient.patch(`/admin/payments/${id}/decision`, body);
  return data?.data;
}
