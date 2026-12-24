import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createManualLease, listAdminLeases } from '@/features/leases/leases.api';
import { listAdminUsers } from '@/features/users/users.api';
import { listPublicRooms } from '@/features/rooms/rooms.api';
import { IDENTITY_STATUS, LEASE_STATUS, ROOM_STATUS } from '@/constants/enums';
import { formatDateWIB, getTodayWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminLeasesPage() {
  const queryClient = useQueryClient();
  const todayWIB = getTodayWIB();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [manualFilter, setManualFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [showManualForm, setShowManualForm] = useState(false);
  const [userId, setUserId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [startDate, setStartDate] = useState(todayWIB);
  const [endDate, setEndDate] = useState('');
  const [feedback, setFeedback] = useState(null);

  const queryParams = {
    page,
    limit: 20,
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    ...(manualFilter !== 'ALL' ? { isManual: manualFilter } : {}),
  };

  const leasesQuery = useQuery({
    queryKey: ['admin', 'leases', queryParams],
    queryFn: () => listAdminLeases(queryParams),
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
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Daftar Sewa & Sewa Manual
          </h1>
          <p className="text-muted">
            Pengelola dapat membuat sewa manual bagi penghuni di luar alur pembayaran aplikasi.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowManualForm((v) => !v)}>
          {showManualForm ? 'Tutup Form' : '+ Buat Sewa Manual'}
        </Button>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {showManualForm && (
        <Card compact as="form" onSubmit={handleCreateManual} style={{ gap: 12 }}>
          <h2 className="rk-h2" style={{ fontSize: '1.1rem' }}>
            Buat Sewa Manual (Tanpa Transaksi Pembayaran)
          </h2>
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
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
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
                    <option key={r.id} value={r.id}>
                      Kamar {r.roomNumber} · {r.roomType?.name}
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Tanggal Mulai (≤ Hari Ini WIB)</span>
              <input
                type="date"
                className="input"
                required
                max={todayWIB}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Tanggal Akhir (≥ Hari Ini WIB)</span>
              <input
                type="date"
                className="input"
                required
                min={startDate || todayWIB}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          </div>
          <Button type="submit" variant="primary" block loading={createMutation.isPending}>
            {createMutation.isPending ? 'Membuat Sewa...' : 'Aktifkan Sewa Manual'}
          </Button>
        </Card>
      )}

      <div className="row" style={{ gap: 8 }}>
        <select
          className="select"
          style={{ width: '100%', maxWidth: 190 }}
          aria-label="Filter status sewa"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">Semua Status</option>
          <option value={LEASE_STATUS.ACTIVE}>Aktif</option>
          <option value={LEASE_STATUS.ENDED}>Berakhir</option>
          <option value={LEASE_STATUS.CANCELLED}>Dibatalkan</option>
        </select>
        <select
          className="select"
          style={{ width: '100%', maxWidth: 190 }}
          aria-label="Filter sumber sewa"
          value={manualFilter}
          onChange={(e) => {
            setManualFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">Semua Sumber</option>
          <option value="false">Aplikasi</option>
          <option value="true">Dibuat Manual</option>
        </select>
      </div>

      {leasesQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : leasesQuery.isError ? (
        <ErrorState
          message={extractApiError(leasesQuery.error).message}
          onRetry={() => leasesQuery.refetch()}
        />
      ) : leases.length === 0 ? (
        <EmptyState
          title="Belum ada data sewa"
          description="Tidak ada masa sewa yang sesuai dengan filter saat ini."
        />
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

      <Pagination meta={leasesQuery.data?.meta} onPageChange={setPage} />
    </div>
  );
}
