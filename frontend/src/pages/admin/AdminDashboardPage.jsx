import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getAdminDashboard } from '@/features/dashboard/dashboard.api';
import { ROUTES } from '@/routes/routePaths';
import { STATUS_META } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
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

  const pendingIdentities = data.identityQueue?.pendingVerification ?? 0;
  const pendingPayments = data.paymentQueue?.total ?? 0;
  const pendingRefunds = data.refundQueue?.total ?? 0;
  const totalPendingQueue = pendingIdentities + pendingPayments + pendingRefunds;
  const totalOverdue =
    (data.identityQueue?.overdueReview ?? 0) +
    (data.paymentQueue?.overdueReview ?? 0) +
    (data.refundQueue?.overdueReview ?? 0);

  return (
    <div className="rk-stack">
      {/* Kartu Hero Gelap Antrean */}
      <Card variant="dark" className="rk-card--panel">
        <p style={{ opacity: 0.92 }}>Menunggu verifikasi</p>
        <div className="rk-hero-num tabular">{totalPendingQueue}</div>
        <p style={{ opacity: 0.92 }}>
          {totalOverdue > 0
            ? `${totalOverdue} sudah lewat batas waktu tinjauan`
            : `${pendingIdentities} identitas · ${pendingPayments} bayar · ${pendingRefunds} refund`}
        </p>
        <Button variant="primary" block to={ROUTES.ADMIN_IDENTITIES}>
          Buka antrean
        </Button>
      </Card>

      {/* Grid Metrik 2x2 (4 kolom di desktop) */}
      <div className="rk-grid-metrics">
        <Link to={ROUTES.ADMIN_ROOMS} className="rk-card rk-card--panel rk-card-link">
          <h2 className="rk-h2 tabular" style={{ fontSize: '2rem' }}>
            {rooms.AVAILABLE ?? 0}
          </h2>
          <p className="text-muted">kamar tersedia</p>
        </Link>
        <Link to={ROUTES.ADMIN_ROOMS} className="rk-card rk-card--panel rk-card-link">
          <h2 className="rk-h2 tabular" style={{ fontSize: '2rem' }}>
            {rooms.OCCUPIED ?? 0}
          </h2>
          <p className="text-muted">kamar terisi</p>
        </Link>
        <Link to={ROUTES.ADMIN_COMPLAINTS} className="rk-card rk-card--panel rk-card-link">
          <h2 className="rk-h2 tabular" style={{ fontSize: '2rem' }}>
            {data.complaints?.unresolved ?? 0}
          </h2>
          <p className="text-muted">pengaduan terbuka</p>
        </Link>
        <Link to={ROUTES.ADMIN_REFUNDS} className="rk-card rk-card--panel rk-card-link">
          <h2 className="rk-h2 tabular" style={{ fontSize: '2rem' }}>
            {pendingRefunds}
          </h2>
          <p className="text-muted">refund menunggu</p>
        </Link>
      </div>

      {/* Kartu Pemasukan Kuning */}
      <Card variant="accent" className="rk-card--panel">
        <p>Pemasukan bulan ini (simulasi)</p>
        <h2 className="rk-h2 tabular">
          {formatIDR(data.transactionSummary?.approvedAmount || 0)}
        </h2>
        <span style={{ fontSize: '0.8125rem' }}>
          Periode {data.transactionSummary?.period || '-'} · Penyewa aktif:{' '}
          <strong>{data.activeTenants ?? 0}</strong>
        </span>
      </Card>

      {byType && Object.keys(byType).length > 0 && (
        <div className="rk-inline">
          {Object.entries(byType).map(([type, info]) => {
            const amount = typeof info === 'number' ? info : info?.amount ?? 0;
            return (
              <span key={type} className="rk-pill">
                {STATUS_META[type]?.label || type}: <strong className="tabular">{formatIDR(amount)}</strong>
              </span>
            );
          })}
        </div>
      )}

      {/* Ringkasan Antrean & Pantauan */}
      <div className="rk-grid-auto">
        <Card className="rk-card--panel">
          <div className="rk-row">
            <strong>Antrean prioritas</strong>
            <Button variant="secondary" size="sm" to={ROUTES.ADMIN_LEASES}>
              + Sewa manual
            </Button>
          </div>
          <Link to={ROUTES.ADMIN_IDENTITIES} className="rk-subcard rk-card-link">
            <div className="rk-row">
              <strong>Verifikasi Identitas</strong>
              <span className="rk-pill">{pendingIdentities}</span>
            </div>
            <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
              {data.identityQueue?.needsRevision ?? 0} perlu perbaikan
            </span>
          </Link>
          <Link to={ROUTES.ADMIN_PAYMENTS} className="rk-subcard rk-card-link">
            <div className="rk-row">
              <strong>Verifikasi Pembayaran</strong>
              <div className="rk-inline" style={{ gap: 6 }}>
                <OverdueReviewBadge show={(data.paymentQueue?.overdueReview ?? 0) > 0} />
                <span className="rk-pill rk-pill--accent">{pendingPayments}</span>
              </div>
            </div>
            <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
              Target tinjauan 24 jam
            </span>
          </Link>
          <Link to={ROUTES.ADMIN_BILLS} className="rk-subcard rk-card-link">
            <div className="rk-row">
              <strong>Tagihan Layanan</strong>
              <span className="rk-pill rk-pill--danger">{data.bills?.overdue ?? 0} terlambat</span>
            </div>
            <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
              {data.bills?.unpaid ?? 0} belum dibayar
            </span>
          </Link>
        </Card>

        <div className="rk-stack">
          <Card className="rk-card--panel">
            <div className="rk-row">
              <strong>Sewa segera berakhir</strong>
              <span className="rk-pill">Pantau</span>
            </div>
            {leasesEndingSoon.length === 0 ? (
              <p className="text-muted">Tidak ada sewa yang akan berakhir dalam waktu dekat.</p>
            ) : (
              leasesEndingSoon.map((l) => (
                <div key={l.id} className="rk-subcard">
                  <div className="rk-row">
                    <strong>
                      Kamar {l.room?.roomNumber} · {l.daysLeft} hari lagi
                    </strong>
                    <span className="rk-pill rk-pill--warning">{formatDateWIB(l.endDate)}</span>
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
                    {l.user?.name}
                  </span>
                </div>
              ))
            )}
          </Card>

          <Card className="rk-card--panel">
            <div className="rk-row">
              <strong>Kamar terkunci & perlu aksi</strong>
              <span className="rk-pill">{rooms.LOCKED ?? 0} terkunci</span>
            </div>
            {lockedRooms.map((lr) => (
              <div key={lr.id || lr.roomNumber} className="rk-subcard">
                <strong>Kamar {lr.roomNumber}</strong>
                <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
                  Terkunci {lr.lockedHours} jam (menunggu verifikasi bayar)
                </span>
              </div>
            ))}
            {roomsAwaitingAction.map((r) => (
              <div key={r.id} className="rk-notice rk-notice--accent rk-row">
                <div>
                  <strong>Kamar {r.roomNumber}</strong>
                  <div style={{ fontSize: '0.8125rem' }}>
                    Sewa berakhir {formatDateWIB(r.lastLeaseEndDate)}.
                  </div>
                </div>
                <Button variant="selected" size="sm" to={ROUTES.ADMIN_ROOMS}>
                  Perbarui
                </Button>
              </div>
            ))}
            {lockedRooms.length === 0 && roomsAwaitingAction.length === 0 && (
              <p className="text-muted">Semua kamar terkendali dan tidak ada tindakan tertunda.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
