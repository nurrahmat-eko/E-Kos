import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import {
  BILL_STATUS,
  COMPLAINT_STATUS,
  IDENTITY_STATUS,
  LEASE_STATUS,
  STATUS_META,
} from '@/constants/enums';
import { listMyBills } from '@/features/bills/bills.api';
import { listMyNotifications } from '@/features/notifications/notifications.api';
import { getMyLeases } from '@/features/leases/leases.api';
import { listMyComplaints } from '@/features/complaints/complaints.api';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const IDENTITY_DESCRIPTIONS = {
  [IDENTITY_STATUS.APPROVED]:
    'Identitasmu sudah disetujui. Silakan pilih kamar tersedia di rak kunci.',
  [IDENTITY_STATUS.PENDING_VERIFICATION]:
    'Dokumen identitasmu sedang ditinjau pengelola. Kamu akan diberi kabar lewat notifikasi.',
  [IDENTITY_STATUS.NEEDS_REVISION]:
    'Ada bagian dokumen identitas yang perlu diperbaiki agar bisa diverifikasi.',
  [IDENTITY_STATUS.REJECTED_FINAL]:
    'Verifikasi identitas tidak dapat disetujui. Hubungi pengelola jika butuh bantuan.',
};

export function PortalDashboardPage() {
  const { isActiveTenant, identityStatus, activeLease } = useAuth();

  const billsQuery = useQuery({
    queryKey: ['bills', 'me', { page: 1, limit: 10 }],
    queryFn: () => listMyBills({ page: 1, limit: 10 }),
  });

  const notifQuery = useQuery({
    queryKey: ['notifications', 'me', { page: 1, limit: 5 }],
    queryFn: () => listMyNotifications({ page: 1, limit: 5 }),
  });

  const leasesQuery = useQuery({
    queryKey: ['leases', 'me'],
    queryFn: getMyLeases,
    enabled: Boolean(isActiveTenant),
  });

  const complaintsQuery = useQuery({
    queryKey: ['complaints', 'me', { page: 1, limit: 20 }],
    queryFn: () => listMyComplaints({ page: 1, limit: 20 }),
    enabled: Boolean(isActiveTenant),
  });

  const unpaidBills = (billsQuery.data?.items ?? []).filter(
    (bill) => bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.OVERDUE
  );
  const firstUnpaid = unpaidBills[0] || null;
  const latestNotification = (notifQuery.data?.items ?? [])[0] || null;

  const leaseItems = Array.isArray(leasesQuery.data)
    ? leasesQuery.data
    : leasesQuery.data?.history ?? [];
  const currentLeaseDetail =
    leasesQuery.data?.active ||
    leasesQuery.data?.activeLease ||
    leaseItems.find((item) => item.id === activeLease?.id || item.status === LEASE_STATUS.ACTIVE);
  const roomTypeName = currentLeaseDetail?.room?.roomType?.name || '';

  const openComplaintsCount = (complaintsQuery.data?.items ?? []).filter(
    (item) =>
      item.status === COMPLAINT_STATUS.SUBMITTED || item.status === COMPLAINT_STATUS.IN_PROGRESS
  ).length;

  const daysLeft = activeLease ? getDaysRemaining(activeLease.endDate) : 0;
  const identityMeta = STATUS_META[identityStatus] || { label: 'Belum Diunggah' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {isActiveTenant && activeLease ? (
        <Card variant="dark" className="rk-card--panel">
          <p style={{ opacity: 0.92 }}>Kuncimu</p>
          <div className="rk-row">
            <div className="rk-hero-num">{activeLease.roomNumber}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {activeLease.isManual && <span className="rk-pill">Manual</span>}
              <span className="rk-pill">Sewa aktif</span>
            </div>
          </div>
          <p style={{ opacity: 0.92 }}>
            {roomTypeName ? `Tipe ${roomTypeName} · ` : ''}berakhir{' '}
            {formatDateWIB(activeLease.endDate)}
          </p>
          <h2 className="rk-h2">
            {daysLeft >= 0 ? `Sisa ${daysLeft} hari` : 'Masa sewa telah berakhir'}
          </h2>
          {daysLeft >= 0 ? (
            <Button variant="primary" block to={ROUTES.PORTAL_RENEWAL}>
              Perpanjang sewa
            </Button>
          ) : (
            <Button variant="primary" block to={ROUTES.PORTAL_LEASE}>
              Lihat detail sewa
            </Button>
          )}
        </Card>
      ) : (
        <Card variant="dark" className="rk-card--panel">
          <p style={{ opacity: 0.92 }}>Status akunmu</p>
          <div className="rk-row">
            <h2 className="rk-h2" style={{ fontSize: '1.75rem' }}>
              {identityMeta.label}
            </h2>
            <span className="rk-pill">Calon penyewa</span>
          </div>
          <p style={{ opacity: 0.92 }}>
            {IDENTITY_DESCRIPTIONS[identityStatus] ||
              'Unggah data dan dokumen identitas untuk mulai menyewa kamar.'}
          </p>
          {identityStatus === IDENTITY_STATUS.APPROVED ? (
            <Button variant="primary" block to={ROUTES.ROOMS}>
              Pilih kamar
            </Button>
          ) : (
            <Button variant="primary" block to={ROUTES.PORTAL_IDENTITY}>
              Lengkapi identitas
            </Button>
          )}
        </Card>
      )}

      {/* Tagihan */}
      {billsQuery.isLoading ? (
        <Skeleton rows={2} mediaHeight={0} />
      ) : billsQuery.isError ? (
        <ErrorState
          title="Tagihan gagal dimuat"
          message={extractApiError(billsQuery.error).message}
          onRetry={() => billsQuery.refetch()}
        />
      ) : firstUnpaid ? (
        <Card variant="accent" className="rk-card--panel">
          <p>
            Perlu dibayar{unpaidBills.length > 1 ? ` (${unpaidBills.length} tagihan)` : ''}
          </p>
          <div className="rk-row">
            <h2 className="rk-h2 tabular">{formatIDR(firstUnpaid.amount)}</h2>
            <span style={{ fontSize: '0.8125rem' }}>
              {firstUnpaid.dueDate
                ? `jatuh tempo ${formatDateWIB(firstUnpaid.dueDate)}`
                : firstUnpaid.periodLabel}
            </span>
          </div>
          <Button variant="selected" block to={ROUTES.PORTAL_BILLS}>
            Bayar tagihan
          </Button>
        </Card>
      ) : (
        isActiveTenant && (
          <Card className="rk-card--panel">
            <div className="rk-row">
              <strong>Semua tagihan lunas</strong>
              <Link to={ROUTES.PORTAL_PAYMENTS} className="rk-pill">
                Riwayat pembayaran
              </Link>
            </div>
          </Card>
        )
      )}

      {/* Grid 2 Kolom Ringkas */}
      <div className="rk-grid-2">
        {isActiveTenant ? (
          <Link to={ROUTES.PORTAL_COMPLAINTS} className="rk-card rk-card--panel rk-card-link">
            <h2 className="rk-h2 tabular">
              {complaintsQuery.isLoading ? '…' : openComplaintsCount}
            </h2>
            <p className="text-muted">pengaduan diproses</p>
          </Link>
        ) : (
          <Link to={ROUTES.PORTAL_PAYMENTS} className="rk-card rk-card--panel rk-card-link">
            <h2 className="rk-h2">Transaksi</h2>
            <p className="text-muted">riwayat & bukti bayar</p>
          </Link>
        )}

        <Link to={ROUTES.HOUSE_RULES} className="rk-card rk-card--panel rk-card-link">
          <h2 className="rk-h2">Aturan</h2>
          <p className="text-muted">baca peraturan kos</p>
        </Link>
      </div>

      {/* Notifikasi Terbaru */}
      {notifQuery.isLoading ? (
        <Skeleton rows={2} mediaHeight={0} />
      ) : notifQuery.isError ? (
        <ErrorState
          title="Notifikasi gagal dimuat"
          message={extractApiError(notifQuery.error).message}
          onRetry={() => notifQuery.refetch()}
        />
      ) : latestNotification ? (
        <Link to={ROUTES.PORTAL_NOTIFICATIONS} className="rk-card rk-card--panel rk-card-link">
          <div className="rk-row">
            <strong>{latestNotification.title}</strong>
            <span className={`rk-pill ${latestNotification.isRead ? '' : 'rk-pill--accent'}`}>
              {latestNotification.isRead ? 'Dibaca' : 'Baru'}
            </span>
          </div>
          <p className="text-muted">{latestNotification.message}</p>
        </Link>
      ) : (
        <EmptyState
          title="Belum ada notifikasi"
          description="Pembaruan sewa dan tagihan akan muncul di sini."
        />
      )}
    </div>
  );
}
