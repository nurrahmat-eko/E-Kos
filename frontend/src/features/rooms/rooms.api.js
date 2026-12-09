import { apiClient } from '@/services/apiClient';

export async function listPublicRooms(params = {}) {
  const { data } = await apiClient.get('/public/rooms', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function getPublicRoom(id) {
  const { data } = await apiClient.get(`/public/rooms/${id}`);
  return data?.data;
}

export async function getLatestHouseRule() {
  const { data } = await apiClient.get('/public/house-rules/latest');
  return data?.data;
}

// ---------- Admin ----------

export async function listAdminRoomTypes(params = { page: 1, limit: 100 }) {
  const { data } = await apiClient.get('/admin/room-types', { params });
  return { items: data?.data ?? [], meta: data?.meta ?? null };
}

export async function createRoomType(body) {
  const { data } = await apiClient.post('/admin/room-types', body);
  return data?.data;
}

export async function updateRoomType(id, body) {
  const { data } = await apiClient.patch(`/admin/room-types/${id}`, body);
  return data?.data;
}

export async function createRoom({ roomTypeId, roomNumber, photos = [] }) {
  if (photos.length > 0) {
    const fd = new FormData();
    fd.append('roomTypeId', roomTypeId);
    fd.append('roomNumber', roomNumber);
    photos.forEach((f) => fd.append('photos', f));
    const { data } = await apiClient.post('/admin/rooms', fd);
    return data?.data;
  }
  const { data } = await apiClient.post('/admin/rooms', { roomTypeId, roomNumber });
  return data?.data;
}

export async function updateRoom(id, { roomTypeId, roomNumber, status, photos = [] }) {
  if (photos.length > 0) {
    const fd = new FormData();
    if (roomTypeId) fd.append('roomTypeId', roomTypeId);
    if (roomNumber) fd.append('roomNumber', roomNumber);
    if (status) fd.append('status', status);
    photos.forEach((f) => fd.append('photos', f));
    const { data } = await apiClient.patch(`/admin/rooms/${id}`, fd);
    return data?.data;
  }
  const body = {};
  if (roomTypeId !== undefined) body.roomTypeId = roomTypeId;
  if (roomNumber !== undefined) body.roomNumber = roomNumber;
  if (status !== undefined) body.status = status;
  const { data } = await apiClient.patch(`/admin/rooms/${id}`, body);
  return data?.data;
}

export async function setRoomTypePricing(roomTypeId, monthlyPrice) {
  const { data } = await apiClient.put(`/admin/pricing/${roomTypeId}`, {
    monthlyPrice: Number(monthlyPrice),
  });
  return data?.data;
}

export async function setDiscounts(discounts) {
  const { data } = await apiClient.put('/admin/discounts', { discounts });
  return data?.data;
}

export async function publishHouseRule(content) {
  const { data } = await apiClient.post('/admin/house-rules', { content });
  return data?.data;
}
