import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelPayment, listMyPayments } from '@/features/payments/payments.api';
import { PAYMENT_STATUS, STATUS_META } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const TYPE_FILTERS = [
  { value: 'ALL', label: 'Semua' },
  { value: 'INITIAL_RENT', label: 'Sewa awal' },
  { value: 'RENEWAL', label: 'Perpanjangan' },
  { value: 'SERVICE_BILL', label: 'Tagihan' },
];

export function MyPaymentsPage() {
  const queryClient = useQueryClient();
  const { refreshSession } = useAuth();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const queryParams = {
    page,
    limit: 20,
    ...(typeFilter !== 'ALL' ? { type: typeFilter } : {}),
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['payments', 'me', queryParams],
    queryFn: () => listMyPayments(queryParams),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPayment,
    onSuccess: async () => {
      setConfirmCancelId(null);
      setActionError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['leases', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['bills', 'me'] }),
        refreshSession(),
      ]);
    },
    onError: (err) => {
      setConfirmCancelId(null);
      setActionError(extractApiError(err).message);
    },
  });

  const payments = data?.items ?? [];

  return (
    <div className="rk-stack">
      <div className="rk-grid-2" role="tablist" aria-label="Tampilan tagihan dan riwayat">
        <Button variant="secondary" size="sm" block to={ROUTES.PORTAL_BILLS}>
          Tagihan
        </Button>
        <Button variant="selected" size="sm" block to={ROUTES.PORTAL_PAYMENTS}>
          Riwayat
        </Button>
      </div>

      <SimulationBanner compact />

      <div className="rk-tab-row" role="group" aria-label="Filter jenis transaksi">
        {TYPE_FILTERS.map((item) => (
          <Button
            key={item.value}
            type="button"
            variant={typeFilter === item.value ? 'selected' : 'secondary'}
            size="sm"
            aria-pressed={typeFilter === item.value}
            onClick={() => {
              setTypeFilter(item.value);
              setPage(1);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {actionError && (
        <div className="rk-notice rk-notice--danger" role="alert">
          {actionError}
        </div>
      )}

      <h2 className="rk-h2">Riwayat pembayaran</h2>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />
      ) : payments.length === 0 ? (
        <EmptyState
          title="Belum ada transaksi"
          description="Riwayat pembayaran sewa dan tagihan layanan akan muncul di sini."
        />
      ) : (
        <div className="rk-stack">
          {payments.map((tx) => {
            const isPending = tx.status === PAYMENT_STATUS.PENDING_VERIFICATION;
            return (
              <Card key={tx.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>{STATUS_META[tx.type]?.label || tx.type}</strong>
                  <StatusBadge status={tx.status} />
                </div>

                <p className="text-muted">
                  <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                    {formatIDR(tx.amount)}
                  </strong>{' '}
                  · {formatDateTimeWIB(tx.submittedAt)}
                </p>

                <div className="text-muted font-mono" style={{ fontSize: '0.75rem' }}>
                  {tx.transactionCode}
                  {tx.roomNumber ? ` · Kamar ${tx.roomNumber}` : ''}
                  {tx.durationMonths ? ` · ${tx.durationMonths} bln` : ''}
                </div>

                {tx.rejectionReason && (
                  <div className="rk-notice rk-notice--danger" style={{ padding: '10px 12px' }}>
                    <span>
                      Alasan Penolakan: <strong>{tx.rejectionReason}</strong>
                    </span>
                  </div>
                )}

                {isPending ? (
                  <div className="rk-grid-2">
                    <Button variant="primary" size="sm" block to={`/portal/payments/${tx.id}/receipt`}>
                      Lihat bukti
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      block
                      disabled={cancelMutation.isPending}
                      onClick={() => setConfirmCancelId(tx.id)}
                    >
                      Batalkan
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    block
                    to={`/portal/payments/${tx.id}/receipt`}
                  >
                    Lihat bukti
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  block
                  aria-expanded={previewId === tx.id}
                  onClick={() => setPreviewId(previewId === tx.id ? null : tx.id)}
                >
                  {previewId === tx.id ? 'Tutup berkas bayar' : 'Pratinjau berkas bayar'}
                </Button>

                {previewId === tx.id && (
                  <PrivateFileViewer fileUrl={tx.proofFileUrl} fallbackLabel="Bukti Pembayaran" />
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmCancelId)}
        title="Batalkan Pembayaran Menunggu Verifikasi?"
        message="Pembatalan mandiri akan mengembalikan status kamar menjadi Tersedia (untuk sewa awal), tagihan kembali Belum Dibayar/Terlambat, atau mengakhiri sewa jika perpanjangan sudah melewati batas waktu."
        confirmLabel="Ya, Batalkan"
        variant="danger"
        isPending={cancelMutation.isPending}
        onCancel={() => setConfirmCancelId(null)}
        onConfirm={() => {
          if (confirmCancelId) cancelMutation.mutate(confirmCancelId);
        }}
      />
    </div>
  );
}
