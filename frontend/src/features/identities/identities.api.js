import { apiClient } from '@/services/apiClient';

export async function getMyIdentity() {
  const { data } = await apiClient.get('/identity/me');
  return data?.data;
}

export async function uploadIdentity({ fullName, phoneNumber, idNumber, documentFile }) {
  const fd = new FormData();
  fd.append('fullName', fullName);
  fd.append('phoneNumber', phoneNumber);
  fd.append('idNumber', idNumber);
  fd.append('documentFile', documentFile);
  const { data } = await apiClient.post('/identity', fd);
  return data?.data;
}

// ---------- Admin ----------

export async function listAdminIdentities(params = {}) {
  const { data } = await apiClient.get('/admin/identities', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function decideIdentity(id, { status, reason, fixInstruction }) {
  const body = { status };
  if (reason) body.reason = reason;
  if (fixInstruction) body.fixInstruction = fixInstruction;
  const { data } = await apiClient.patch(`/admin/identities/${id}/decision`, body);
  return data?.data;
}
