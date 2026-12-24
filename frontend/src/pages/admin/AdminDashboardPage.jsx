import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminDashboard } from '@/features/dashboard/dashboard.api';
import { ROUTES } from '@/routes/routePaths';
import { ROOM_STATUS, STATUS_META } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: getAdminDashboard,
    staleTime: 0,
  });

  if (isLoading) {
    return <Skeleton rows={4} mediaHeight={90} />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Dashboard gagal dimuat"
        message={error ? extractApiError(error).message : 'Data dashboard tidak tersedia.'}
        onRetry={() => refetch()}
      />
    );
  }

  const rooms = data.rooms || {};
  const lockedRooms = rooms.lockedRooms || [];
  const roomsAwaitingAction = data.roomsAwaitingAction || [];
  const leasesEndingSoon = data.leasesEndingSoon || [];
  const byType = data.transactionSummary?.byType || null;

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h2" style={{ fontSize: '1.6rem' }}>
            Dashboard Operasional
          </h1>
          <p className="text-muted">
            Penyewa aktif: <strong>{data.activeTenants ?? 0}</strong> · Transaksi disetujui{' '}
            <strong>{data.transactionSummary?.period || '-'}</strong>:{' '}
            <strong className="tabular">{formatIDR(data.transactionSummary?.approvedAmount || 0)}</strong>
          </p>
        </div>
        <Button variant="primary" size="sm" to={ROUTES.ADMIN_LEASES}>
          + Buat Sewa Manual
        </Button>
      </div>

      {/* 4 Kartu Status Kamar */}
      <div className="grid-4">
        <Card compact style={{ gap: 6 }}>
          <StatusBadge status={ROOM_STATUS.AVAILABLE} />
          <strong className="tabular" style={{ fontSize: '1.5rem' }}>{rooms.AVAILABLE ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Siap disewa langsung</span>
        </Card>
        <Card compact style={{ gap: 6 }}>
          <StatusBadge status={ROOM_STATUS.LOCKED} />
          <strong className="tabular" style={{ fontSize: '1.5rem' }}>{rooms.LOCKED ?? 0}</strong>
          {lockedRooms.length > 0 ? (
            <div className="stack-xs" style={{ fontSize: '0.76rem' }}>
              {lockedRooms.map((lr) => (
                <span key={lr.id || lr.roomNumber} className="text-muted">
                  {lr.roomNumber} · {lr.lockedHours} jam
                </span>
              ))}
            </div>
          ) : (
            <span className="text-muted" style={{ fontSize: '0.78rem' }}>Tidak ada kamar terkunci</span>
          )}
        </Card>
        <Card compact style={{ gap: 6 }}>
          <StatusBadge status={ROOM_STATUS.OCCUPIED} />
          <strong className="tabular" style={{ fontSize: '1.5rem' }}>{rooms.OCCUPIED ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
            {roomsAwaitingAction.length} sewa berakhir perlu aksi
          </span>
        </Card>
        <Card compact style={{ gap: 6 }}>
          <StatusBadge status={ROOM_STATUS.MAINTENANCE} />
          <strong className="tabular" style={{ fontSize: '1.5rem' }}>{rooms.MAINTENANCE ?? 0}</strong>
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>Dalam perawatan</span>
        </Card>
      </div>

      {byType && Object.keys(byType).length > 0 && (
        <Card compact style={{ gap: 8 }}>
          <strong>Rincian Transaksi Disetujui per Jenis</strong>
          <div className="row" style={{ gap: 12 }}>
            {Object.entries(byType).map(([type, info]) => {
              const amount = typeof info === 'number' ? info : info?.amount ?? 0;
              return (
                <div key={type} className="card-subtle" style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem' }}>
                  <span className="text-muted">{STATUS_META[type]?.label || type}: </span>
                  <strong className="tabular">{formatIDR(amount)}</strong>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Antrean Prioritas */}
      <div className="grid-2">
        <Card compact style={{ gap: 10 }}>
          <strong>Antrean Prioritas</strong>

          <Link to={ROUTES.ADMIN_IDENTITIES} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Verifikasi Identitas</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {data.identityQueue?.pendingVerification ?? 0} menunggu · {data.identityQueue?.needsRevision ?? 0} perlu perbaikan
              </span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <OverdueReviewBadge show={(data.identityQueue?.overdueReview ?? 0) > 0} />
              <span className="badge badge-info">{data.identityQueue?.pendingVerification ?? 0}</span>
            </div>
          </Link>

          <Link to={ROUTES.ADMIN_PAYMENTS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Verifikasi Pembayaran</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {data.paymentQueue?.total ?? 0} menunggu verifikasi (target 24 jam)
              </span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <OverdueReviewBadge show={(data.paymentQueue?.overdueReview ?? 0) > 0} />
              <span className="badge badge-warning">{data.paymentQueue?.total ?? 0}</span>
            </div>
          </Link>

          <Link to={ROUTES.ADMIN_REFUNDS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Antrean Refund</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {data.refundQueue?.total ?? 0} menunggu/ditinjau (batas 48 jam)
              </span>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <OverdueReviewBadge show={(data.refundQueue?.overdueReview ?? 0) > 0} />
              <span className="badge badge-warning">{data.refundQueue?.total ?? 0}</span>
            </div>
          </Link>

          <Link to={ROUTES.ADMIN_BILLS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Tagihan Layanan</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {data.bills?.unpaid ?? 0} belum dibayar · {data.bills?.overdue ?? 0} terlambat
              </span>
            </div>
            <span className="badge badge-danger">{data.bills?.overdue ?? 0}</span>
          </Link>

          <Link to={ROUTES.ADMIN_COMPLAINTS} className="card-subtle row-between">
            <div className="stack-xs">
              <strong style={{ fontSize: '0.86rem' }}>Pengaduan Belum Selesai</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {data.complaints?.submitted ?? 0} diajukan · {data.complaints?.inProgress ?? 0} diproses
              </span>
            </div>
            <span className="badge badge-info">{data.complaints?.unresolved ?? 0}</span>
          </Link>
        </Card>

        <div className="stack-md">
          <Card compact style={{ gap: 10 }}>
            <strong>Kamar dari Sewa Berakhir (Perlu Aksi)</strong>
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
                  <Button variant="selected" size="sm" to={ROUTES.ADMIN_ROOMS}>
                    Perbarui
                  </Button>
                </div>
              ))
            )}
          </Card>

          <Card compact style={{ gap: 10 }}>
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
          </Card>
        </div>
      </div>
    </div>
  );
}
