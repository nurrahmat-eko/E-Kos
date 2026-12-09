import { apiClient } from '@/services/apiClient';

export async function createComplaint({ title, description, attachment }) {
  const fd = new FormData();
  fd.append('title', title);
  fd.append('description', description);
  if (attachment) fd.append('attachment', attachment);
  const { data } = await apiClient.post('/complaints', fd);
  return data?.data;
}

export async function listMyComplaints(params = {}) {
  const { data } = await apiClient.get('/complaints/me', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

// ---------- Admin ----------

export async function listAdminComplaints(params = {}) {
  const { data } = await apiClient.get('/admin/complaints', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function updateAdminComplaint(id, { status, note, isInternal }) {
  const body = {};
  if (status) body.status = status;
  if (note) {
    body.note = note;
    if (isInternal !== undefined) body.isInternal = Boolean(isInternal);
  }
  const { data } = await apiClient.patch(`/admin/complaints/${id}`, body);
  return data?.data;
}
