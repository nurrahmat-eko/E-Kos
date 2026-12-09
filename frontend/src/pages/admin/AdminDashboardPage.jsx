import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminDashboard } from '@/features/dashboard/dashboard.api';
import { ROUTES } from '@/routes/routePaths';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';

export function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: getAdminDashboard,
    staleTime: 0,
  });

  if (isLoading) {
    return <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>Memuat ringkasan dashboard admin...</div>;
  }

  if (isError || !data) {
    return (
      <div className="alert alert-danger row-between">
        <span>{extractApiError(error).message}</span>
        <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
          Coba Lagi
        </button>
      </div>
    );
  }

  const rooms = data.rooms || {};
  const lockedRooms = rooms.lockedRooms || [];
  const roomsAwaitingAction = data.roomsAwaitingAction || [];
  const leasesEndingSoon = data.leasesEndingSoon || [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.6rem' }}>Dashboard Operasional Admin</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Penyewa aktif: <strong>{data.activeTenants ?? 0}</strong> · Transaksi disetujui bulan{' '}
            <strong>{data.transactionSummary?.period || '-'}</strong>:{' '}
            <strong className="tabular">{formatIDR(data.transactionSummary?.approvedAmount || 0)}</strong>
          </p>
        </div>
        <Link to={ROUTES.ADMIN_LEASES} className="btn btn-primary btn-sm">
          + Buat Sewa Manual
        </Link>
      </div>

      {/* 4 Kartu Status Kamar */}
      <div className="grid-4">
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.AVAILABLE} />
          <strong style={{ fontSize: '1.5rem' }}>{rooms.AVAILABLE ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>Siap disewa langsung</span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.LOCKED} />
          <strong style={{ fontSize: '1.5rem' }}>{rooms.LOCKED ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
            {lockedRooms[0]
              ? `${lockedRooms[0].roomNumber} · Terkunci ${lockedRooms[0].lockedHours} jam`
              : 'Tidak ada kamar terkunci'}
          </span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.OCCUPIED} />
          <strong style={{ fontSize: '1.5rem' }}>{rooms.OCCUPIED ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
            {roomsAwaitingAction.length} sewa berakhir perlu aksi
          </span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.MAINTENANCE} />
          <strong style={{ fontSize: '1.5rem' }}>{rooms.MAINTENANCE ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>Dalam perawatan</span>
        </div>
      </div>

      {/* Antrean Prioritas */}
      <div className="grid-2">
        <div className="card stack-sm">
          <strong>Antrean Prioritas</strong>

          <Link to={ROUTES.ADMIN_IDENTITIES} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Verifikasi Identitas</strong>
              <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                {data.identityQueue?.pendingVerification ?? 0} menunggu · {data.identityQueue?.needsRevision ?? 0} perlu perbaikan
              </span>
            </div>
            <span className="badge badge-info">{data.identityQueue?.pendingVerification ?? 0}</span>
          </Link>

          <Link to={ROUTES.ADMIN_PAYMENTS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Verifikasi Pembayaran</strong>
              <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                {data.paymentQueue?.total ?? 0} menunggu verifikasi (target 24 jam)
              </span>
            </div>
            <div className="row" style={{ gap: '0.35rem' }}>
              <OverdueReviewBadge show={(data.paymentQueue?.overdueReview ?? 0) > 0} />
              <span className="badge badge-warning">{data.paymentQueue?.total ?? 0}</span>
            </div>
          </Link>

          <Link to={ROUTES.ADMIN_REFUNDS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Antrean Refund</strong>
              <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                {data.refundQueue?.total ?? 0} menunggu/ditinjau (batas 48 jam)
              </span>
            </div>
            <div className="row" style={{ gap: '0.35rem' }}>
              <OverdueReviewBadge show={(data.refundQueue?.overdueReview ?? 0) > 0} />
              <span className="badge badge-warning">{data.refundQueue?.total ?? 0}</span>
            </div>
          </Link>

          <Link to={ROUTES.ADMIN_BILLS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Tagihan Layanan</strong>
              <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                {data.bills?.unpaid ?? 0} belum dibayar · {data.bills?.overdue ?? 0} terlambat
              </span>
            </div>
            <span className="badge badge-danger">{data.bills?.overdue ?? 0}</span>
          </Link>

          <Link to={ROUTES.ADMIN_COMPLAINTS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Pengaduan Belum Selesai</strong>
              <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                {data.complaints?.submitted ?? 0} diajukan · {data.complaints?.inProgress ?? 0} diproses
              </span>
            </div>
            <span className="badge badge-info">{data.complaints?.unresolved ?? 0}</span>
          </Link>
        </div>

        <div className="stack-md">
          <div className="card stack-sm">
            <strong>Kamar dari Sewa Berakhir (Menunggu Aksi Admin)</strong>
            {roomsAwaitingAction.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                Semua kamar dari sewa berakhir sudah diperbarui.
              </p>
            ) : (
              roomsAwaitingAction.map((r) => (
                <div key={r.id} className="alert alert-warning row-between">
                  <div className="stack-xs">
                    <strong>Kamar {r.roomNumber}</strong>
                    <span style={{ fontSize: '0.78rem' }}>
                      Sewa berakhir {formatDateWIB(r.lastLeaseEndDate)} · Status kamar masih Terisi.
                    </span>
                  </div>
                  <Link to={ROUTES.ADMIN_ROOMS} className="btn btn-sm btn-secondary">
                    Perbarui
                  </Link>
                </div>
              ))
            )}
          </div>

          <div className="card stack-sm">
            <strong>Sewa Mendekati Berakhir</strong>
            {leasesEndingSoon.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                Tidak ada sewa yang akan berakhir dalam waktu dekat.
              </p>
            ) : (
              leasesEndingSoon.map((l) => (
                <div key={l.id} className="card-subtle row-between" style={{ fontSize: '0.82rem' }}>
                  <span>
                    <strong>Kamar {l.room?.roomNumber}</strong> · {l.user?.name}
                  </span>
                  <span className="badge badge-warning">
                    Sisa {l.daysLeft} hari ({formatDateWIB(l.endDate)})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
