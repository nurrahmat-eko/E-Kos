import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { BILL_STATUS, IDENTITY_STATUS } from '@/constants/enums';
import { listMyBills } from '@/features/bills/bills.api';
import { listMyNotifications } from '@/features/notifications/notifications.api';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB, getDaysRemaining, getLeaseProgressPercent } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function PortalDashboardPage() {
  const { user, isActiveTenant, identityStatus, activeLease } = useAuth();

  const billsQuery = useQuery({
    queryKey: ['bills', 'me', { page: 1, limit: 10 }],
    queryFn: () => listMyBills({ page: 1, limit: 10 }),
  });

  const notifQuery = useQuery({
    queryKey: ['notifications', 'me', { page: 1, limit: 5 }],
    queryFn: () => listMyNotifications({ page: 1, limit: 5 }),
  });

  const unpaidBills = (billsQuery.data?.items ?? []).filter(
    (b) => b.status === BILL_STATUS.UNPAID || b.status === BILL_STATUS.OVERDUE
  );
  const notifications = notifQuery.data?.items ?? [];
  const daysLeft = activeLease ? getDaysRemaining(activeLease.endDate) : 0;
  const progressPercent = activeLease
    ? getLeaseProgressPercent(activeLease.startDate, activeLease.endDate)
    : identityStatus === IDENTITY_STATUS.APPROVED
      ? 66
      : 33;

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 className="rk-h1" style={{ fontSize: 'clamp(1.65rem, 6vw, 2.15rem)' }}>
          Halo, {user?.name || 'Pengguna'}
        </h1>
        <p className="text-muted">
          {isActiveTenant
            ? 'Pantau masa sewa, tagihan layanan, pengaduan, dan bukti transaksi Anda di sini.'
            : 'Lengkapi verifikasi identitas untuk mulai menyewa kamar yang tersedia.'}
        </p>
      </div>

      {isActiveTenant && activeLease ? (
        <Card variant="dark" style={{ gap: 14 }}>
          <div className="row-between">
            <div>
              <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>Kamar Huni Aktif</div>
              <h2 className="rk-h2" style={{ fontSize: '1.55rem' }}>
                Kamar {activeLease.roomNumber}
              </h2>
            </div>
            <div className="row" style={{ gap: 6 }}>
              {activeLease.isManual && (
                <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
              )}
              <StatusBadge status={activeLease.status} />
            </div>
          </div>

          <div className="stack-xs">
            <div className="row-between" style={{ fontSize: '0.82rem' }}>
              <span style={{ opacity: 0.9 }}>
                Berakhir {formatDateWIB(activeLease.endDate)} (23:59 WIB)
              </span>
              <strong>Sisa {daysLeft} hari</strong>
            </div>
            <div className="progress-track" style={{ background: 'rgba(242, 247, 244, 0.22)' }}>
              <div
                className="progress-fill"
                style={{ width: `${progressPercent}%`, background: 'var(--color-accent)' }}
              />
            </div>
          </div>

          <div className="grid-2">
            <Button variant="primary" block to={ROUTES.PORTAL_RENEWAL}>
              Perpanjang Masa Sewa
            </Button>
            <Button variant="surface" block to={ROUTES.PORTAL_LEASE}>
              Detail Masa Sewa
            </Button>
          </div>
        </Card>
      ) : (
        <Card style={{ gap: 14 }}>
          <div className="row-between">
            <strong>Progres Penyewaan Langsung</strong>
            <StatusBadge status={identityStatus} />
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="text-muted">
            {identityStatus === IDENTITY_STATUS.APPROVED
              ? 'Identitas Anda sudah disetujui. Silakan pilih kamar tersedia di rak kunci untuk melanjutkan penyewaan.'
              : 'Unggah data dan dokumen identitas terlebih dahulu agar pengelola dapat memverifikasi akun Anda.'}
          </p>
          <div className="grid-2">
            <Button variant="secondary" block to={ROUTES.PORTAL_IDENTITY}>
              Status Identitas
            </Button>
            <Button variant="primary" block to={ROUTES.ROOMS}>
              Lihat Rak Kunci →
            </Button>
          </div>
        </Card>
      )}

      <div className="grid-2">
        <Card style={{ gap: 12 }}>
          <div className="row-between">
            <strong>Tagihan Layanan</strong>
            <Link to={ROUTES.PORTAL_BILLS} className="text-primary" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Lihat Semua →
            </Link>
          </div>
          {billsQuery.isLoading ? (
            <Skeleton rows={2} mediaHeight={0} />
          ) : billsQuery.isError ? (
            <ErrorState
              title="Tagihan gagal dimuat"
              message={extractApiError(billsQuery.error).message}
              onRetry={() => billsQuery.refetch()}
            />
          ) : unpaidBills.length > 0 ? (
            <div className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.86rem' }}>
                  {unpaidBills[0].service?.name || 'Layanan Tambahan'}
                </strong>
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                  {unpaidBills[0].periodLabel} · {formatIDR(unpaidBills[0].amount)}
                </span>
              </div>
              <StatusBadge status={unpaidBills[0].status} />
            </div>
          ) : (
            <EmptyState
              title="Tidak ada tagihan"
              description="Semua tagihan layanan Anda sudah lunas."
            />
          )}
        </Card>

        <Card style={{ gap: 12 }}>
          <div className="row-between">
            <strong>Notifikasi Terbaru</strong>
            <Link to={ROUTES.PORTAL_NOTIFICATIONS} className="text-primary" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
              Semua →
            </Link>
          </div>
          {notifQuery.isLoading ? (
            <Skeleton rows={2} mediaHeight={0} />
          ) : notifQuery.isError ? (
            <ErrorState
              title="Notifikasi gagal dimuat"
              message={extractApiError(notifQuery.error).message}
              onRetry={() => notifQuery.refetch()}
            />
          ) : notifications.length === 0 ? (
            <EmptyState
              title="Belum ada notifikasi"
              description="Pembaruan sewa dan tagihan akan muncul di sini."
            />
          ) : (
            <div className="stack-xs">
              {notifications.slice(0, 2).map((n) => (
                <div key={n.id} className="card-subtle stack-xs">
                  <strong style={{ fontSize: '0.84rem' }}>{n.title}</strong>
                  <span className="text-muted" style={{ fontSize: '0.78rem' }}>{n.message}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
