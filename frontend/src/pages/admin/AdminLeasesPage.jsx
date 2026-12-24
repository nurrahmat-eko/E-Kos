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
    <div className="rk-stack">
      <Button
        type="button"
        variant={showManualForm ? 'secondary' : 'primary'}
        block
        aria-expanded={showManualForm}
        onClick={() => setShowManualForm((v) => !v)}
      >
        {showManualForm ? 'Tutup form sewa manual' : '+ Catat Sewa Manual'}
      </Button>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {showManualForm && (
        <Card as="form" className="rk-card--panel" onSubmit={handleCreateManual} style={{ gap: 12 }}>
          <h2 className="rk-h2">Catat Sewa Manual</h2>
          <p className="text-muted">Bagi penghuni di luar alur pembayaran aplikasi.</p>
          <div className="rk-grid-auto">
            <label className="rk-field">
              <span className="rk-field-label">Pengguna (identitas disetujui)</span>
              <select
                className="rk-select"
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
            <label className="rk-field">
              <span className="rk-field-label">Kamar tersedia</span>
              <select
                className="rk-select"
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
            <label className="rk-field">
              <span className="rk-field-label">Tanggal mulai (≤ hari ini WIB)</span>
              <input
                type="date"
                className="rk-control"
                required
                max={todayWIB}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </label>
            <label className="rk-field">
              <span className="rk-field-label">Tanggal akhir (≥ mulai)</span>
              <input
                type="date"
                className="rk-control"
                required
                min={startDate || todayWIB}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          </div>
          <Button type="submit" variant="primary" block loading={createMutation.isPending}>
            {createMutation.isPending ? 'Mengaktifkan...' : 'Aktifkan sewa manual'}
          </Button>
        </Card>
      )}

      <div className="rk-grid-2">
        <select
          className="rk-select"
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
          className="rk-select"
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
        <div className="rk-grid-auto">
          {leases.map((lease) => (
            <Card key={lease.id} className="rk-card--panel">
              <div className="rk-row">
                <strong>
                  Kamar {lease.room?.roomNumber} · {lease.user?.name}
                </strong>
                <StatusBadge status={lease.status} />
              </div>
              <p className="text-muted">
                {formatDateWIB(lease.startDate)} – {formatDateWIB(lease.endDate)}
              </p>
              <div className="rk-row">
                <span className="text-muted" style={{ fontSize: '0.75rem', overflowWrap: 'anywhere' }}>
                  {lease.user?.email}
                </span>
                {lease.isManual ? (
                  <StatusBadge status="MANUAL" labelOverride="Manual" variantOverride="info" />
                ) : (
                  <span className="rk-pill">Aplikasi</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination meta={leasesQuery.data?.meta} onPageChange={setPage} />
    </div>
  );
}
