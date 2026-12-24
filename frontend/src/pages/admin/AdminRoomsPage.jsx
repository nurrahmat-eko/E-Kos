import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createRoom,
  createRoomType,
  listAdminRoomTypes,
  listPublicRooms,
  updateRoom,
  updateRoomType,
} from '@/features/rooms/rooms.api';
import { ROOM_STATUS } from '@/constants/enums';
import { resolvePublicFileUrl } from '@/services/fileService';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { validateUploadFile } from '@/utils/validation.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminRoomsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('rooms');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState(null);

  // Create Room state
  const [roomNumber, setRoomNumber] = useState('');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [roomPhotos, setRoomPhotos] = useState([]);

  // Edit Room state
  const [editingRoom, setEditingRoom] = useState(null);
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editRoomTypeId, setEditRoomTypeId] = useState('');
  const [editRoomPhotos, setEditRoomPhotos] = useState([]);

  // Create Room Type state
  const [typeName, setTypeName] = useState('');
  const [typeDesc, setTypeDesc] = useState('');
  const [typeFacilities, setTypeFacilities] = useState('');

  // Edit Room Type state
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [editTypeName, setEditTypeName] = useState('');
  const [editTypeDesc, setEditTypeDesc] = useState('');
  const [editTypeFacilities, setEditTypeFacilities] = useState('');

  const roomsQuery = useQuery({
    queryKey: ['public', 'rooms', { page, limit: 20 }],
    queryFn: () => listPublicRooms({ page, limit: 20 }),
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
      setRoomPhotos([]);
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
    mutationFn: ({ id, ...body }) => updateRoom(id, body),
    onSuccess: async (_data, vars) => {
      const isEdit =
        vars.roomNumber !== undefined ||
        vars.roomTypeId !== undefined ||
        (vars.photos && vars.photos.length > 0);
      if (isEdit) {
        setEditingRoom(null);
        setEditRoomPhotos([]);
      }
      setFeedback({
        type: 'success',
        text: isEdit ? 'Data kamar berhasil diperbarui.' : 'Status kamar berhasil diperbarui.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'room-types'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const updateTypeMutation = useMutation({
    mutationFn: ({ id, body }) => updateRoomType(id, body),
    onSuccess: async () => {
      setEditingTypeId(null);
      setFeedback({ type: 'success', text: 'Tipe kamar berhasil diperbarui.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'room-types'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const rooms = roomsQuery.data?.items ?? [];
  const roomTypes = typesQuery.data?.items ?? [];

  const handleSelectPhotos = (fileList, currentPhotos, setPhotos) => {
    setFeedback(null);
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (currentPhotos.length + incoming.length > 5) {
      setFeedback({ type: 'danger', text: 'Maksimal 5 foto per kamar.' });
      return;
    }

    for (const file of incoming) {
      const check = validateUploadFile(file, { allowPdf: false });
      if (!check.valid) {
        setFeedback({ type: 'danger', text: `${file.name}: ${check.error}` });
        return;
      }
    }

    setPhotos([...currentPhotos, ...incoming]);
  };

  const handleCreateRoom = (e) => {
    e.preventDefault();
    setFeedback(null);
    const targetType = roomTypeId || roomTypes[0]?.id;
    if (!targetType) {
      setFeedback({ type: 'danger', text: 'Buat tipe kamar terlebih dahulu sebelum menambah kamar.' });
      return;
    }
    createRoomMutation.mutate({
      roomNumber: roomNumber.trim(),
      roomTypeId: targetType,
      photos: roomPhotos,
    });
  };

  const openEditRoom = (room) => {
    setFeedback(null);
    setEditingRoom(room);
    setEditRoomNumber(room.roomNumber || '');
    setEditRoomTypeId(room.roomType?.id || roomTypes[0]?.id || '');
    setEditRoomPhotos([]);
  };

  const handleEditRoomSubmit = (e) => {
    e.preventDefault();
    if (!editingRoom) return;
    setFeedback(null);
    updateRoomMutation.mutate({
      id: editingRoom.id,
      roomNumber: editRoomNumber.trim(),
      roomTypeId: editRoomTypeId,
      photos: editRoomPhotos,
    });
  };

  const openEditType = (t) => {
    setFeedback(null);
    setEditingTypeId(t.id);
    setEditTypeName(t.name || '');
    setEditTypeDesc(t.description || '');
    setEditTypeFacilities((t.facilities || []).join(', '));
  };

  const handleEditTypeSubmit = (e) => {
    e.preventDefault();
    if (!editingTypeId) return;
    setFeedback(null);
    const facilities = editTypeFacilities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateTypeMutation.mutate({
      id: editingTypeId,
      body: {
        name: editTypeName.trim(),
        description: editTypeDesc.trim() || null,
        facilities,
      },
    });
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
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Kelola Kamar & Tipe Kamar
          </h1>
          <p className="text-muted">
            Status <strong>Terkunci</strong> hanya diatur sistem; kamar dengan sewa aktif tidak dapat diubah manual.
          </p>
        </div>

        <div className="segmented segmented-2" style={{ width: '100%', maxWidth: 260 }} role="group" aria-label="Pilih tab">
          <button
            type="button"
            aria-pressed={tab === 'rooms'}
            className={`segmented-btn ${tab === 'rooms' ? 'active' : ''}`}
            onClick={() => setTab('rooms')}
          >
            Kamar ({roomsQuery.data?.meta?.total ?? rooms.length})
          </button>
          <button
            type="button"
            aria-pressed={tab === 'types'}
            className={`segmented-btn ${tab === 'types' ? 'active' : ''}`}
            onClick={() => setTab('types')}
          >
            Tipe ({roomTypes.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {tab === 'rooms' ? (
        <>
          <Card compact as="form" onSubmit={handleCreateRoom} style={{ gap: 12 }}>
            <div className="grid-3" style={{ alignItems: 'end' }}>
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
              <Button type="submit" variant="primary" block loading={createRoomMutation.isPending}>
                {createRoomMutation.isPending ? 'Menambah...' : '+ Tambah Kamar'}
              </Button>
            </div>

            <div className="field">
              <span className="field-label">Foto Kamar (Opsional · Maks. 5 JPG/PNG, maks. 5 MB/foto)</span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png"
                className="input"
                onChange={(e) => {
                  handleSelectPhotos(e.target.files, roomPhotos, setRoomPhotos);
                  e.target.value = '';
                }}
              />
              {roomPhotos.length > 0 && (
                <div className="row" style={{ gap: 8, marginTop: 6 }}>
                  {roomPhotos.map((file, idx) => (
                    <Button
                      key={`${file.name}-${idx}`}
                      variant="muted"
                      size="sm"
                      onClick={() => setRoomPhotos(roomPhotos.filter((_, i) => i !== idx))}
                      aria-label={`Hapus ${file.name}`}
                    >
                      {file.name} ×
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {editingRoom && (
            <Card compact as="form" onSubmit={handleEditRoomSubmit} style={{ gap: 12 }}>
              <div className="row-between">
                <h2 className="rk-h2" style={{ fontSize: '1.1rem' }}>
                  Edit Kamar {editingRoom.roomNumber}
                </h2>
                <Button variant="ghost" size="sm" onClick={() => setEditingRoom(null)}>
                  Batal
                </Button>
              </div>
              <div className="grid-2">
                <label className="field">
                  <span className="field-label">Nomor Kamar</span>
                  <input
                    className="input"
                    required
                    value={editRoomNumber}
                    onChange={(e) => setEditRoomNumber(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Tipe Kamar</span>
                  <select
                    className="select"
                    value={editRoomTypeId}
                    onChange={(e) => setEditRoomTypeId(e.target.value)}
                  >
                    {roomTypes.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="field">
                <span className="field-label">Ganti Foto Kamar (Opsional · Maks. 5 JPG/PNG)</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png"
                  className="input"
                  onChange={(e) => {
                    handleSelectPhotos(e.target.files, editRoomPhotos, setEditRoomPhotos);
                    e.target.value = '';
                  }}
                />
                {editRoomPhotos.length > 0 && (
                  <div className="row" style={{ gap: 8, marginTop: 6 }}>
                    {editRoomPhotos.map((file, idx) => (
                      <Button
                        key={`${file.name}-${idx}`}
                        variant="muted"
                        size="sm"
                        onClick={() => setEditRoomPhotos(editRoomPhotos.filter((_, i) => i !== idx))}
                        aria-label={`Hapus ${file.name}`}
                      >
                        {file.name} ×
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <div className="row" style={{ gap: 8 }}>
                <Button type="submit" variant="primary" size="sm" loading={updateRoomMutation.isPending}>
                  {updateRoomMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setEditingRoom(null)}>
                  Batal
                </Button>
              </div>
            </Card>
          )}

          {roomsQuery.isLoading ? (
            <Skeleton rows={3} mediaHeight={80} />
          ) : roomsQuery.isError ? (
            <ErrorState
              message={extractApiError(roomsQuery.error).message}
              onRetry={() => roomsQuery.refetch()}
            />
          ) : rooms.length === 0 ? (
            <EmptyState
              title="Belum ada kamar"
              description="Tambahkan kamar baru menggunakan formulir di atas."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Foto</th>
                    <th>Kamar</th>
                    <th>Tipe & Harga/Bln</th>
                    <th>Status</th>
                    <th>Ubah Status Manual</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((room) => {
                    const thumbUrl = resolvePublicFileUrl(room.photos?.[0]);
                    return (
                      <tr key={room.id}>
                        <td>
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={`Kamar ${room.roomNumber}`}
                              style={{ width: 52, height: 38, objectFit: 'cover', borderRadius: 8 }}
                            />
                          ) : (
                            <span className="text-muted" style={{ fontSize: '0.75rem' }}>—</span>
                          )}
                        </td>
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
                              style={{ minWidth: 160, maxWidth: 195 }}
                              aria-label={`Ubah status kamar ${room.roomNumber}`}
                              disabled={updateRoomMutation.isPending}
                              value={room.status}
                              onChange={(e) =>
                                updateRoomMutation.mutate({ id: room.id, status: e.target.value })
                              }
                            >
                              {room.status === ROOM_STATUS.OCCUPIED && (
                                <option value={ROOM_STATUS.OCCUPIED} disabled>
                                  Terisi (ubah manual)
                                </option>
                              )}
                              <option value={ROOM_STATUS.AVAILABLE}>Tersedia</option>
                              <option value={ROOM_STATUS.MAINTENANCE}>Dalam Perawatan</option>
                            </select>
                          )}
                        </td>
                        <td>
                          <Button variant="secondary" size="sm" onClick={() => openEditRoom(room)}>
                            Edit
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination meta={roomsQuery.data?.meta} onPageChange={setPage} />
        </>
      ) : (
        <>
          <Card compact as="form" onSubmit={handleCreateType} style={{ gap: 12 }}>
            <h2 className="rk-h2" style={{ fontSize: '1.1rem' }}>Tambah Tipe Kamar</h2>
            <div className="grid-2">
              <label className="field">
                <span className="field-label">Nama Tipe</span>
                <input
                  className="input"
                  required
                  placeholder="Contoh: Deluxe Kayu"
                  value={typeName}
                  onChange={(e) => setTypeName(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Fasilitas (pisahkan dengan koma)</span>
                <input
                  className="input"
                  placeholder="AC, Wi-Fi, Kamar Mandi Dalam"
                  value={typeFacilities}
                  onChange={(e) => setTypeFacilities(e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Deskripsi (Opsional)</span>
              <textarea
                className="textarea"
                rows={2}
                value={typeDesc}
                onChange={(e) => setTypeDesc(e.target.value)}
              />
            </label>
            <Button type="submit" variant="primary" loading={createTypeMutation.isPending}>
              {createTypeMutation.isPending ? 'Menyimpan...' : '+ Simpan Tipe Kamar'}
            </Button>
          </Card>

          {typesQuery.isLoading ? (
            <Skeleton rows={2} mediaHeight={60} />
          ) : typesQuery.isError ? (
            <ErrorState
              message={extractApiError(typesQuery.error).message}
              onRetry={() => typesQuery.refetch()}
            />
          ) : roomTypes.length === 0 ? (
            <EmptyState
              title="Belum ada tipe kamar"
              description="Tambahkan minimal satu tipe kamar sebelum menambahkan kamar."
            />
          ) : (
            <div className="grid-2">
              {roomTypes.map((t) => (
                <Card compact key={t.id} style={{ gap: 8 }}>
                  {editingTypeId === t.id ? (
                    <form className="stack-sm" onSubmit={handleEditTypeSubmit}>
                      <label className="field">
                        <span className="field-label">Nama Tipe</span>
                        <input
                          className="input"
                          required
                          value={editTypeName}
                          onChange={(e) => setEditTypeName(e.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span className="field-label">Fasilitas (pisahkan dengan koma)</span>
                        <input
                          className="input"
                          value={editTypeFacilities}
                          onChange={(e) => setEditTypeFacilities(e.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span className="field-label">Deskripsi (Opsional)</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={editTypeDesc}
                          onChange={(e) => setEditTypeDesc(e.target.value)}
                        />
                      </label>
                      <div className="row" style={{ gap: 8 }}>
                        <Button type="submit" variant="primary" size="sm" loading={updateTypeMutation.isPending}>
                          {updateTypeMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setEditingTypeId(null)}>
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="row-between">
                        <strong>{t.name}</strong>
                        <div className="row" style={{ gap: 6 }}>
                          <span className="badge badge-neutral">{t.roomCount} kamar</span>
                          <Button variant="secondary" size="sm" onClick={() => openEditType(t)}>
                            Edit
                          </Button>
                        </div>
                      </div>
                      {t.description && (
                        <p className="text-muted" style={{ fontSize: '0.82rem' }}>{t.description}</p>
                      )}
                      <div className="row" style={{ gap: 6 }}>
                        {(t.facilities || []).map((f) => (
                          <span key={f} className="chip">{f}</span>
                        ))}
                      </div>
                      <div className="tabular text-primary" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                        {t.rentalPrice ? `${formatIDR(t.rentalPrice.monthlyPrice)} / bulan` : 'Harga belum ditetapkan'}
                      </div>
                    </>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
