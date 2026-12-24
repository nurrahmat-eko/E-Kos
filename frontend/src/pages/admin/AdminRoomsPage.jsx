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
import { ROUTES } from '@/routes/routePaths';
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
  const [search, setSearch] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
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
      setShowCreateRoom(false);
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

  const allRooms = roomsQuery.data?.items ?? [];
  const queryText = search.trim().toLowerCase();
  const rooms = queryText
    ? allRooms.filter(
        (r) =>
          String(r.roomNumber || '').toLowerCase().includes(queryText) ||
          String(r.roomType?.name || '').toLowerCase().includes(queryText)
      )
    : allRooms;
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
      setFeedback({
        type: 'danger',
        text: 'Buat tipe kamar terlebih dahulu sebelum menambah kamar.',
      });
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
    <div className="rk-stack">
      <div className="rk-tab-grid-3" role="tablist" aria-label="Tab kelola kamar">
        <Button
          type="button"
          variant={tab === 'rooms' ? 'selected' : 'secondary'}
          size="sm"
          block
          aria-pressed={tab === 'rooms'}
          onClick={() => setTab('rooms')}
        >
          Kamar ({roomsQuery.data?.meta?.total ?? allRooms.length})
        </Button>
        <Button
          type="button"
          variant={tab === 'types' ? 'selected' : 'secondary'}
          size="sm"
          block
          aria-pressed={tab === 'types'}
          onClick={() => setTab('types')}
        >
          Tipe ({roomTypes.length})
        </Button>
        <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_PRICING}>
          Harga
        </Button>
      </div>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {tab === 'rooms' ? (
        <>
          <input
            type="search"
            className="rk-control"
            aria-label="Cari kamar"
            placeholder="Cari kamar"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Button
            type="button"
            variant={showCreateRoom ? 'secondary' : 'primary'}
            block
            aria-expanded={showCreateRoom}
            onClick={() => setShowCreateRoom((prev) => !prev)}
          >
            {showCreateRoom ? 'Tutup form tambah' : '+ Tambah kamar'}
          </Button>

          {showCreateRoom && (
            <Card as="form" className="rk-card--panel" onSubmit={handleCreateRoom} style={{ gap: 12 }}>
              <h2 className="rk-h2">Tambah kamar baru</h2>
              <div className="rk-grid-auto">
                <label className="rk-field">
                  <span className="rk-field-label">Nomor kamar</span>
                  <input
                    className="rk-control"
                    required
                    placeholder="Contoh: A-101"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                  />
                </label>
                <label className="rk-field">
                  <span className="rk-field-label">Tipe kamar</span>
                  <select
                    className="rk-select"
                    value={roomTypeId || roomTypes[0]?.id || ''}
                    onChange={(e) => setRoomTypeId(e.target.value)}
                  >
                    {roomTypes.length === 0 ? (
                      <option value="">Belum ada tipe kamar</option>
                    ) : (
                      roomTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))
                    )}
                  </select>
                </label>
              </div>
              <label className="rk-field">
                <span className="rk-field-label">Foto kamar (opsional · maks. 5 JPG/PNG)</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png"
                  className="rk-control"
                  onChange={(e) => {
                    handleSelectPhotos(e.target.files, roomPhotos, setRoomPhotos);
                    e.target.value = '';
                  }}
                />
              </label>
              {roomPhotos.length > 0 && (
                <div className="rk-inline">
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
              <Button type="submit" variant="primary" block loading={createRoomMutation.isPending}>
                {createRoomMutation.isPending ? 'Menambah...' : 'Simpan kamar'}
              </Button>
            </Card>
          )}

          {editingRoom && (
            <Card as="form" className="rk-card--panel" onSubmit={handleEditRoomSubmit} style={{ gap: 12 }}>
              <div className="rk-row">
                <h2 className="rk-h2">Edit Kamar {editingRoom.roomNumber}</h2>
                <Button variant="ghost" size="sm" onClick={() => setEditingRoom(null)}>
                  Batal
                </Button>
              </div>
              <div className="rk-grid-auto">
                <label className="rk-field">
                  <span className="rk-field-label">Nomor kamar</span>
                  <input
                    className="rk-control"
                    required
                    value={editRoomNumber}
                    onChange={(e) => setEditRoomNumber(e.target.value)}
                  />
                </label>
                <label className="rk-field">
                  <span className="rk-field-label">Tipe kamar</span>
                  <select
                    className="rk-select"
                    value={editRoomTypeId}
                    onChange={(e) => setEditRoomTypeId(e.target.value)}
                  >
                    {roomTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="rk-field">
                <span className="rk-field-label">Ganti foto kamar (opsional · maks. 5 JPG/PNG)</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png"
                  className="rk-control"
                  onChange={(e) => {
                    handleSelectPhotos(e.target.files, editRoomPhotos, setEditRoomPhotos);
                    e.target.value = '';
                  }}
                />
              </label>
              {editRoomPhotos.length > 0 && (
                <div className="rk-inline">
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
              <div className="rk-grid-2">
                <Button type="submit" variant="primary" block loading={updateRoomMutation.isPending}>
                  {updateRoomMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                </Button>
                <Button variant="secondary" block onClick={() => setEditingRoom(null)}>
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
              description={
                queryText
                  ? 'Tidak ada kamar yang cocok dengan pencarian.'
                  : 'Tambahkan kamar baru menggunakan tombol di atas.'
              }
            />
          ) : (
            <div className="rk-grid-auto">
              {rooms.map((room) => {
                const thumbUrl = resolvePublicFileUrl(room.photos?.[0]);
                return (
                  <Card key={room.id} className="rk-card--panel">
                    <div className="rk-row">
                      <div className="rk-inline" style={{ gap: 10 }}>
                        {thumbUrl && (
                          <img
                            src={thumbUrl}
                            alt={`Kamar ${room.roomNumber}`}
                            style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 8 }}
                          />
                        )}
                        <strong>
                          {room.roomNumber} · {room.roomType?.name}
                        </strong>
                      </div>
                      <StatusBadge status={room.status} />
                    </div>

                    <p className="text-muted">
                      <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                        {room.monthlyPrice ? `${formatIDR(room.monthlyPrice)} / bln` : 'Harga belum diatur'}
                      </strong>{' '}
                      ·{' '}
                      {room.status === ROOM_STATUS.LOCKED
                        ? 'Status dikunci selama proses bayar'
                        : room.status === ROOM_STATUS.OCCUPIED
                          ? 'Terisi'
                          : 'Bisa diubah statusnya'}
                    </p>

                    {room.status !== ROOM_STATUS.LOCKED && (
                      <select
                        className="rk-select"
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

                    <Button variant="secondary" size="sm" block onClick={() => openEditRoom(room)}>
                      Edit
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}

          <Pagination meta={roomsQuery.data?.meta} onPageChange={setPage} />
        </>
      ) : (
        <>
          <Card as="form" className="rk-card--panel" onSubmit={handleCreateType} style={{ gap: 12 }}>
            <h2 className="rk-h2">Tambah tipe kamar</h2>
            <div className="rk-grid-auto">
              <label className="rk-field">
                <span className="rk-field-label">Nama tipe</span>
                <input
                  className="rk-control"
                  required
                  placeholder="Contoh: Deluxe Kayu"
                  value={typeName}
                  onChange={(e) => setTypeName(e.target.value)}
                />
              </label>
              <label className="rk-field">
                <span className="rk-field-label">Fasilitas (pisahkan koma)</span>
                <input
                  className="rk-control"
                  placeholder="AC, Wi-Fi, Kamar Mandi Dalam"
                  value={typeFacilities}
                  onChange={(e) => setTypeFacilities(e.target.value)}
                />
              </label>
            </div>
            <label className="rk-field">
              <span className="rk-field-label">Deskripsi (opsional)</span>
              <textarea
                className="rk-textarea"
                rows={2}
                value={typeDesc}
                onChange={(e) => setTypeDesc(e.target.value)}
              />
            </label>
            <Button type="submit" variant="primary" block loading={createTypeMutation.isPending}>
              {createTypeMutation.isPending ? 'Menyimpan...' : '+ Simpan tipe kamar'}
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
            <div className="rk-grid-auto">
              {roomTypes.map((t) => (
                <Card key={t.id} className="rk-card--panel">
                  {editingTypeId === t.id ? (
                    <form className="rk-stack-sm" onSubmit={handleEditTypeSubmit}>
                      <label className="rk-field">
                        <span className="rk-field-label">Nama tipe</span>
                        <input
                          className="rk-control"
                          required
                          value={editTypeName}
                          onChange={(e) => setEditTypeName(e.target.value)}
                        />
                      </label>
                      <label className="rk-field">
                        <span className="rk-field-label">Fasilitas (pisahkan koma)</span>
                        <input
                          className="rk-control"
                          value={editTypeFacilities}
                          onChange={(e) => setEditTypeFacilities(e.target.value)}
                        />
                      </label>
                      <label className="rk-field">
                        <span className="rk-field-label">Deskripsi (opsional)</span>
                        <textarea
                          className="rk-textarea"
                          rows={2}
                          value={editTypeDesc}
                          onChange={(e) => setEditTypeDesc(e.target.value)}
                        />
                      </label>
                      <div className="rk-grid-2">
                        <Button type="submit" variant="primary" size="sm" block loading={updateTypeMutation.isPending}>
                          {updateTypeMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                        <Button variant="secondary" size="sm" block onClick={() => setEditingTypeId(null)}>
                          Batal
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="rk-row">
                        <strong>{t.name}</strong>
                        <span className="rk-pill">{t.roomCount} kamar</span>
                      </div>
                      {t.description && <p className="text-muted">{t.description}</p>}
                      {(t.facilities || []).length > 0 && (
                        <div className="rk-inline" style={{ gap: 6 }}>
                          {t.facilities.map((f) => (
                            <span key={f} className="rk-pill">
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="rk-row">
                        <strong className="tabular text-primary">
                          {t.rentalPrice
                            ? `${formatIDR(t.rentalPrice.monthlyPrice)} / bulan`
                            : 'Harga belum ditetapkan'}
                        </strong>
                        <Button variant="secondary" size="sm" onClick={() => openEditType(t)}>
                          Edit
                        </Button>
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
