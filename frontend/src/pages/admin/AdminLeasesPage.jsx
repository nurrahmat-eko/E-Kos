import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createManualLease, listAdminLeases } from '@/features/leases/leases.api';
import { listAdminUsers } from '@/features/users/users.api';
import { listPublicRooms } from '@/features/rooms/rooms.api';
import { IDENTITY_STATUS, ROOM_STATUS } from '@/constants/enums';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';

export function AdminLeasesPage() {
  const queryClient = useQueryClient();
  const [showManualForm, setShowManualForm] = useState(false);
  const [userId, setUserId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [feedback, setFeedback] = useState(null);

  const leasesQuery = useQuery({
    queryKey: ['admin', 'leases'],
    queryFn: () => listAdminLeases({ page: 1, limit: 50 }),
  });

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', { status: 'ACTIVE', role: 'USER' }],
    queryFn: () => listAdminUsers({ status: 'ACTIVE', role: 'USER', page: 1, limit: 100 }),
    enabled: showManualForm,
  });

  const roomsQuery = useQuery({
    queryKey: ['public', 'rooms', { status: ROOM_STATUS.AVAILABLE }],
    queryFn: () => listPublicRooms({ status: ROOM_STATUS.AVAILABLE, page: 1, limit: 100 }),
    enabled: showManualForm,
  });

  const createMutation = useMutation({
    mutationFn: createManualLease,
    onSuccess: async () => {
      setShowManualForm(false);
      setFeedback({ type: 'success', text: 'Sewa manual berhasil dibuat dan diaktifkan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'leases'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const leases = leasesQuery.data?.items ?? [];
  const eligibleUsers = (usersQuery.data?.items ?? []).filter(
    (u) => u.identityStatus === IDENTITY_STATUS.APPROVED && !u.hasActiveLease
  );
  const availableRooms = roomsQuery.data?.items ?? [];

  const handleCreateManual = (e) => {
    e.preventDefault();
    setFeedback(null);
    const chosenUser = userId || eligibleUsers[0]?.id;
    const chosenRoom = roomId || availableRooms[0]?.id;
    if (!chosenUser || !chosenRoom) {
      setFeedback({ type: 'danger', text: 'Pilih akun beridentitas Disetujui dan kamar Tersedia.' });
      return;
    }
    createMutation.mutate({ userId: chosenUser, roomId: chosenRoom, startDate, endDate });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Daftar Sewa & Sewa Manual</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Admin dapat membuat sewa manual bagi penghuni di luar alur pembayaran aplikasi.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setFeedback(null);
            setShowManualForm(true);
          }}
        >
          + Buat Sewa Manual
        </button>
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      <Modal
        open={showManualForm}
        title="Buat Sewa Manual"
        subtitle="Catat sewa penghuni secara langsung tanpa transaksi pembayaran aplikasi."
        maxWidth={620}
        onClose={() => setShowManualForm(false)}
      >
        <form className="stack-sm" onSubmit={handleCreateManual}>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Akun Pengguna (Identitas Disetujui)</span>
              <select
                className="select"
                required
                value={userId || eligibleUsers[0]?.id || ''}
                onChange={(e) => setUserId(e.target.value)}
              >
                {eligibleUsers.length === 0 ? (
                  <option value="">Tidak ada pengguna memenuhi syarat</option>
                ) : (
                  eligibleUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))
                )}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Kamar Tersedia</span>
              <select
                className="select"
                required
                value={roomId || availableRooms[0]?.id || ''}
                onChange={(e) => setRoomId(e.target.value)}
              >
                {availableRooms.length === 0 ? (
                  <option value="">Tidak ada kamar tersedia</option>
                ) : (
                  availableRooms.map((r) => (
                    <option key={r.id} value={r.id}>Kamar {r.roomNumber} · {r.roomType?.name}</option>
                  ))
                )}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Tanggal Mulai (≤ Hari Ini WIB)</span>
              <input type="date" className="input" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Tanggal Akhir (≥ Hari Ini WIB)</span>
              <input type="date" className="input" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowManualForm(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Membuat Sewa...' : 'Aktifkan Sewa Manual'}
            </button>
          </div>
        </form>
      </Modal>

      {leasesQuery.isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat daftar sewa...</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Penyewa</th>
                <th>Kamar</th>
                <th>Masa Sewa (WIB)</th>
                <th>Sumber</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {leases.map((lease) => (
                <tr key={lease.id}>
                  <td>
                    <strong>{lease.user?.name}</strong>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{lease.user?.email}</div>
                  </td>
                  <td>Kamar {lease.room?.roomNumber}</td>
                  <td>
                    {formatDateWIB(lease.startDate)} – {formatDateWIB(lease.endDate)}
                  </td>
                  <td>
                    {lease.isManual ? (
                      <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
                    ) : (
                      <span>Aplikasi</span>
                    )}
                  </td>
                  <td><StatusBadge status={lease.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
