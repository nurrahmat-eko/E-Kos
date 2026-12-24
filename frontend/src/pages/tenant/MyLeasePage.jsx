import { useQuery } from '@tanstack/react-query';
import { getMyLeases } from '@/features/leases/leases.api';
import { listMyPayments } from '@/features/payments/payments.api';
import { listMyRefunds } from '@/features/refunds/refunds.api';
import { PAYMENT_STATUS, PAYMENT_TYPE, REFUND_STATUS } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function MyLeasePage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['leases', 'me'],
    queryFn: getMyLeases,
  });

  const active = data?.active || null;
  const history = data?.history || [];

  const pendingRenewalsQuery = useQuery({
    queryKey: [
      'payments',
      'me',
      { type: PAYMENT_TYPE.RENEWAL, status: PAYMENT_STATUS.PENDING_VERIFICATION, page: 1, limit: 5 },
    ],
    queryFn: () =>
      listMyPayments({
        type: PAYMENT_TYPE.RENEWAL,
        status: PAYMENT_STATUS.PENDING_VERIFICATION,
        page: 1,
        limit: 5,
      }),
    enabled: Boolean(active),
  });

  const refundsQuery = useQuery({
    queryKey: ['refunds', 'me', { page: 1, limit: 20 }],
    queryFn: () => listMyRefunds({ page: 1, limit: 20 }),
    enabled: Boolean(active),
  });

  if (isLoading) {
    return <Skeleton rows={3} mediaHeight={120} />;
  }

  if (isError) {
    return (
      <ErrorState
        message={extractApiError(error).message}
        onRetry={() => refetch()}
      />
    );
  }

  const daysRemaining = active ? getDaysRemaining(active.endDate) : 0;
  const hasPendingRenewal = (pendingRenewalsQuery.data?.items ?? []).length > 0;
  const hasActiveRefund = (refundsQuery.data?.items ?? []).some(
    (r) =>
      r.status === REFUND_STATUS.PENDING_REVIEW ||
      r.status === REFUND_STATUS.UNDER_REVIEW
  );

  let renewBlockedReason = null;
  if (active) {
    if (daysRemaining <= 0) {
      renewBlockedReason = 'Masa sewa telah melewati tanggal akhir.';
    } else if (hasPendingRenewal) {
      renewBlockedReason = 'Masih ada pembayaran perpanjangan yang menunggu verifikasi.';
    } else if (hasActiveRefund) {
      renewBlockedReason = 'Masih ada pengajuan refund yang sedang ditinjau.';
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Masa Sewa Saya
          </h1>
          <p className="text-muted">
            Perhitungan masa sewa menggunakan bulan kalender penuh pada zona waktu WIB.
          </p>
        </div>
        {active && (
          <Button
            variant={renewBlockedReason ? 'muted' : 'primary'}
            size="sm"
            to={renewBlockedReason ? undefined : ROUTES.PORTAL_RENEWAL}
            disabled={Boolean(renewBlockedReason)}
          >
            Perpanjang Sewa
          </Button>
        )}
      </div>

      {renewBlockedReason && (
        <div className="alert alert-warning" role="status">
          Perpanjangan sementara belum tersedia: {renewBlockedReason}
        </div>
      )}

      {active ? (
        <Card variant="dark" style={{ gap: 14 }}>
          <div className="row-between">
            <div>
              <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>
                {active.room?.roomType?.name || 'Kamar Huni'}
              </div>
              <h2 className="rk-h2" style={{ fontSize: '1.55rem' }}>
                Kamar {active.room?.roomNumber}
              </h2>
            </div>
            <div className="row" style={{ gap: 6 }}>
              {active.isManual && (
                <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
              )}
              <StatusBadge status={active.status} />
            </div>
          </div>

          <div className="grid-3">
            <div className="rk-card" style={{ padding: 14 }}>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Mulai</span>
              <strong>{formatDateWIB(active.startDate)}</strong>
            </div>
            <div className="rk-card" style={{ padding: 14 }}>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Akhir (23:59 WIB)</span>
              <strong>{formatDateWIB(active.endDate)}</strong>
            </div>
            <div className="rk-card" style={{ padding: 14 }}>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Akumulasi Durasi</span>
              <strong>
                {active.accumulatedMonths} Bulan ({daysRemaining} hari tersisa)
              </strong>
            </div>
          </div>

          {active.renewals?.length > 0 && (
            <div className="stack-xs">
              <strong style={{ fontSize: '0.88rem' }}>Riwayat Perpanjangan</strong>
              {active.renewals.map((r) => (
                <div
                  key={r.id}
                  className="rk-card row-between"
                  style={{ flexDirection: 'row', padding: 12, fontSize: '0.84rem' }}
                >
                  <span>
                    +{r.durationMonths} bln ({formatDateWIB(r.previousEndDate)} → {formatDateWIB(r.newEndDate)})
                  </span>
                  {r.isRefunded && <span className="badge badge-danger">Di-refund</span>}
                </div>
              ))}
            </div>
          )}

          <p style={{ fontSize: '0.82rem', opacity: 0.9 }}>
            Perpanjangan tetap diizinkan meskipun dokumen identitas Anda sedang diminta pembaruan oleh pengelola, selama tidak ada transaksi perpanjangan pending atau refund yang sedang diproses.
          </p>
        </Card>
      ) : (
        <EmptyState
          title="Belum ada sewa aktif"
          description="Anda saat ini tidak memiliki masa sewa aktif. Pilih kamar tersedia untuk mulai menyewa."
          actionLabel="Lihat Rak Kunci"
          actionTo={ROUTES.ROOMS}
          actionVariant="primary"
        />
      )}

      {history.length > 0 && (
        <div className="stack-sm">
          <h2 className="rk-h2">Riwayat Sewa Terdahulu</h2>
          {history.map((item) => (
            <Card key={item.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="stack-xs">
                <strong>Kamar {item.room?.roomNumber} · {item.room?.roomType?.name}</strong>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {formatDateWIB(item.startDate)} – {formatDateWIB(item.endDate)}
                </span>
              </div>
              <StatusBadge status={item.status} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
