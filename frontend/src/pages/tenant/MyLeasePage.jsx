import { useQuery } from '@tanstack/react-query';
import { getMyLeases } from '@/features/leases/leases.api';
import { listMyPayments } from '@/features/payments/payments.api';
import { listMyRefunds } from '@/features/refunds/refunds.api';
import { PAYMENT_STATUS, PAYMENT_TYPE, REFUND_STATUS } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { formatDateWIB, getDaysRemaining, getLeaseProgressPercent } from '@/utils/date.util';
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
    return <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />;
  }

  const daysRemaining = active ? getDaysRemaining(active.endDate) : 0;
  const progressPercent = active ? getLeaseProgressPercent(active.startDate, active.endDate) : 0;
  const hasPendingRenewal = (pendingRenewalsQuery.data?.items ?? []).length > 0;
  const hasActiveRefund = (refundsQuery.data?.items ?? []).some(
    (r) => r.status === REFUND_STATUS.PENDING_REVIEW || r.status === REFUND_STATUS.UNDER_REVIEW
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
    <div className="rk-stack">
      {renewBlockedReason && (
        <div className="rk-notice rk-notice--accent" role="status">
          <span>Perpanjangan sementara belum tersedia: {renewBlockedReason}</span>
        </div>
      )}

      {active ? (
        <Card className="rk-card--panel">
          <div className="rk-row">
            <h2 className="rk-h2">Kamar {active.room?.roomNumber}</h2>
            <div className="rk-inline" style={{ gap: 6 }}>
              {active.isManual && (
                <StatusBadge status="MANUAL" labelOverride="Manual" variantOverride="info" />
              )}
              <StatusBadge status={active.status} />
            </div>
          </div>

          <p className="text-muted">
            {formatDateWIB(active.startDate)} – {formatDateWIB(active.endDate)} ·{' '}
            {active.accumulatedMonths} bulan
          </p>

          <div
            className="rk-progress"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres masa sewa"
          >
            <div className="rk-progress-bar" style={{ width: `${progressPercent}%` }} />
          </div>

          <div className="rk-row" style={{ fontSize: '0.8125rem' }}>
            <span className="text-muted">
              {active.room?.roomType?.name ? `Tipe ${active.room.roomType.name}` : 'Kamar huni'}
            </span>
            <strong>{daysRemaining >= 0 ? `Sisa ${daysRemaining} hari` : 'Berakhir'}</strong>
          </div>

          <Button
            variant={renewBlockedReason ? 'muted' : 'primary'}
            block
            to={renewBlockedReason ? undefined : ROUTES.PORTAL_RENEWAL}
            disabled={Boolean(renewBlockedReason)}
          >
            Perpanjang sewa
          </Button>
        </Card>
      ) : (
        <EmptyState
          title="Belum ada sewa aktif"
          description="Anda saat ini tidak memiliki masa sewa aktif. Pilih kamar tersedia di rak kunci."
          actionLabel="Lihat Rak Kunci"
          actionTo={ROUTES.ROOMS}
          actionVariant="primary"
        />
      )}

      {active?.renewals?.length > 0 && (
        <section className="rk-stack-sm" aria-label="Riwayat perpanjangan">
          <h2 className="rk-h2">Riwayat perpanjangan</h2>
          {active.renewals.map((r) => (
            <Card key={r.id} className="rk-card--panel">
              <div className="rk-row">
                <strong>+{r.durationMonths} bulan</strong>
                {r.isRefunded ? (
                  <span className="rk-pill rk-pill--danger">Di-refund</span>
                ) : (
                  <span className="rk-pill rk-pill--success">Tercatat</span>
                )}
              </div>
              <p className="text-muted">
                {formatDateWIB(r.previousEndDate)} → {formatDateWIB(r.newEndDate)}
              </p>
            </Card>
          ))}
        </section>
      )}

      {active && (
        <p className="text-muted" style={{ fontSize: '0.8125rem' }}>
          Perpanjangan tetap diizinkan meskipun dokumen identitas Anda sedang diminta pembaruan,
          selama tidak ada transaksi perpanjangan pending atau refund yang sedang diproses.
        </p>
      )}

      {history.length > 0 && (
        <section className="rk-stack-sm" aria-label="Riwayat sewa">
          <h2 className="rk-h2">Riwayat sewa</h2>
          {history.map((item) => (
            <Card key={item.id} className="rk-card--panel">
              <div className="rk-row">
                <strong>
                  Kamar {item.room?.roomNumber}
                  {item.room?.roomType?.name ? ` · ${item.room.roomType.name}` : ''}
                </strong>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-muted">
                {formatDateWIB(item.startDate)} – {formatDateWIB(item.endDate)}
              </p>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}
