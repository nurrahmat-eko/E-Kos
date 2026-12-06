import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createRoom,
  createRoomType,
  listAdminRoomTypes,
  listPublicRooms,
  updateRoom,
} from '@/features/rooms/rooms.api';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminRoomsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('rooms');
  const [feedback, setFeedback] = useState(null);

  // Create Room state
  const [roomNumber, setRoomNumber] = useState('');
  const [roomTypeId, setRoomTypeId] = useState('');

  // Create Room Type state
  const [typeName, setTypeName] = useState('');
  const [typeDesc, setTypeDesc] = useState('');
  const [typeFacilities, setTypeFacilities] = useState('');

  const roomsQuery = useQuery({
    queryKey: ['public', 'rooms', { page: 1, limit: 100 }],
    queryFn: () => listPublicRooms({ page: 1, limit: 100 }),
  });

  const typesQuery = useQuery({
    queryKey: ['admin', 'room-types'],
    queryFn: () => listAdminRoomTypes({ page: 1, limit: 100 }),
  });

  const createTypeMutation = useMutation({
    mutationFn: createRoomType,
    onSuccess: async () => {
      setTypeName('');
      setTypeDesc('');
      setTypeFacilities('');
      setFeedback({ type: 'success', text: 'Tipe kamar baru berhasil ditambahkan.' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'room-types'] });
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const createRoomMutation = useMutation({
    mutationFn: createRoom,
    onSuccess: async () => {
      setRoomNumber('');
      setFeedback({ type: 'success', text: 'Kamar baru berhasil ditambahkan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'room-types'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const updateRoomMutation = useMutation({
    mutationFn: ({ id, status }) => updateRoom(id, { status }),
    onSuccess: async () => {
      setFeedback({ type: 'success', text: 'Status kamar berhasil diperbarui.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const rooms = roomsQuery.data?.items ?? [];
  const roomTypes = typesQuery.data?.items ?? [];

  const handleCreateRoom = (e) => {
    e.preventDefault();
    setFeedback(null);
    const targetType = roomTypeId || roomTypes[0]?.id;
    if (!targetType) {
      setFeedback({ type: 'danger', text: 'Buat tipe kamar terlebih dahulu sebelum menambah kamar.' });
      return;
    }
    createRoomMutation.mutate({ roomNumber: roomNumber.trim(), roomTypeId: targetType });
  };

  const handleCreateType = (e) => {
    e.preventDefault();
    setFeedback(null);
    const facilities = typeFacilities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    createTypeMutation.mutate({
      name: typeName.trim(),
      description: typeDesc.trim() || null,
      facilities,
    });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Kelola Kamar & Tipe Kamar</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Status <strong>Terkunci</strong> hanya diatur sistem; kamar dengan sewa aktif tidak dapat diubah manual (SRS-2.2).
          </p>
        </div>

        <div className="segmented segmented-2" style={{ width: 240 }}>
          <button type="button" className={`segmented-btn ${tab === 'rooms' ? 'active' : ''}`} onClick={() => setTab('rooms')}>
            Kamar ({rooms.length})
          </button>
          <button type="button" className={`segmented-btn ${tab === 'types' ? 'active' : ''}`} onClick={() => setTab('types')}>
            Tipe ({roomTypes.length})
          </button>
        </div>
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {tab === 'rooms' ? (
        <>
          <form className="card grid-3" onSubmit={handleCreateRoom} style={{ alignItems: 'end' }}>
            <label className="field">
              <span className="field-label">Nomor Kamar Baru</span>
              <input
                className="input"
                required
                placeholder="Contoh: A-101"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Tipe Kamar</span>
              <select
                className="select"
                value={roomTypeId || roomTypes[0]?.id || ''}
                onChange={(e) => setRoomTypeId(e.target.value)}
              >
                {roomTypes.length === 0 ? (
                  <option value="">Belum ada tipe kamar</option>
                ) : (
                  roomTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))
                )}
              </select>
            </label>
            <button type="submit" className="btn btn-primary btn-block" disabled={createRoomMutation.isPending}>
              {createRoomMutation.isPending ? 'Menambah...' : '+ Tambah Kamar'}
            </button>
          </form>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kamar</th>
                  <th>Tipe & Harga/Bln</th>
                  <th>Status</th>
                  <th>Ubah Status Manual</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td><strong>Kamar {room.roomNumber}</strong></td>
                    <td>
                      <div>{room.roomType?.name}</div>
                      <div className="tabular text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                        {room.monthlyPrice ? formatIDR(room.monthlyPrice) : 'Belum diatur'}
                      </div>
                    </td>
                    <td><StatusBadge status={room.status} /></td>
                    <td>
                      {room.status === ROOM_STATUS.LOCKED ? (
                        <span className="text-muted" style={{ fontSize: '0.78rem' }}>Terkunci sistem</span>
                      ) : (
                        <select
                          className="select"
                          style={{ maxWidth: 185 }}
                          disabled={updateRoomMutation.isPending}
                          value={
                            room.status === ROOM_STATUS.MAINTENANCE
                              ? ROOM_STATUS.MAINTENANCE
                              : ROOM_STATUS.AVAILABLE
                          }
                          onChange={(e) =>
                            updateRoomMutation.mutate({ id: room.id, status: e.target.value })
                          }
                        >
                          <option value={ROOM_STATUS.AVAILABLE}>Tersedia</option>
                          <option value={ROOM_STATUS.MAINTENANCE}>Dalam Perawatan</option>
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form className="card stack-sm" onSubmit={handleCreateType}>
            <h2 style={{ fontSize: '1.1rem' }}>Tambah Tipe Kamar</h2>
            <div className="grid-2">
              <label className="field">
                <span className="field-label">Nama Tipe</span>
                <input className="input" required placeholder="Contoh: Deluxe Kayu" value={typeName} onChange={(e) => setTypeName(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Fasilitas (pisahkan dengan koma)</span>
                <input className="input" placeholder="AC, Wi-Fi, Kamar Mandi Dalam" value={typeFacilities} onChange={(e) => setTypeFacilities(e.target.value)} />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Deskripsi (Opsional)</span>
              <textarea className="textarea" rows={2} value={typeDesc} onChange={(e) => setTypeDesc(e.target.value)} />
            </label>
            <button type="submit" className="btn btn-primary" disabled={createTypeMutation.isPending}>
              {createTypeMutation.isPending ? 'Menyimpan...' : '+ Simpan Tipe Kamar'}
            </button>
          </form>

          <div className="grid-2">
            {roomTypes.map((t) => (
              <div key={t.id} className="card stack-xs">
                <div className="row-between">
                  <strong>{t.name}</strong>
                  <span className="badge badge-neutral">{t.roomCount} kamar</span>
                </div>
                {t.description && <p className="text-muted" style={{ fontSize: '0.82rem' }}>{t.description}</p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {(t.facilities || []).map((f) => <span key={f} className="chip">{f}</span>)}
                </div>
                <div className="tabular text-primary" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                  {t.rentalPrice ? `${formatIDR(t.rentalPrice.monthlyPrice)} / bulan` : 'Harga belum ditetapkan'}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
