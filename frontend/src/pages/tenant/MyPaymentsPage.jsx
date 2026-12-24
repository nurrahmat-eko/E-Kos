import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelPayment, listMyPayments } from '@/features/payments/payments.api';
import { PAYMENT_STATUS } from '@/constants/enums';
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
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Riwayat Transaksi & Bukti
          </h1>
          <p className="text-muted">
            Seluruh percobaan pembayaran tersimpan permanen. Transaksi Menunggu Verifikasi dapat dibatalkan secara mandiri.
          </p>
        </div>

        <select
          className="select"
          style={{ width: '100%', maxWidth: 210 }}
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter jenis transaksi"
        >
          <option value="ALL">Semua Jenis</option>
          <option value="INITIAL_RENT">Sewa Awal</option>
          <option value="RENEWAL">Perpanjangan</option>
          <option value="SERVICE_BILL">Tagihan Layanan</option>
        </select>
      </div>

      <SimulationBanner compact />
      {actionError && (
        <div className="alert alert-danger" role="alert">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          title="Belum ada transaksi"
          description="Riwayat pembayaran sewa dan tagihan layanan akan muncul di sini."
        />
      ) : (
        <div className="stack-sm">
          {payments.map((tx) => (
            <Card key={tx.id} style={{ gap: 12 }}>
              <div className="row-between">
                <div className="stack-xs">
                  <div className="row" style={{ gap: 8 }}>
                    <strong className="font-mono">{tx.transactionCode}</strong>
                    <StatusBadge status={tx.type} />
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    {tx.roomNumber ? `Kamar ${tx.roomNumber} · ` : ''}
                    {tx.durationMonths ? `${tx.durationMonths} bln · ` : ''}
                    {formatDateTimeWIB(tx.submittedAt)}
                  </span>
                </div>
                <StatusBadge status={tx.status} />
              </div>

              {tx.rejectionReason && (
                <div className="alert alert-danger" style={{ padding: '0.6rem 0.85rem' }}>
                  Alasan Penolakan: <strong>{tx.rejectionReason}</strong>
                </div>
              )}

              <div
                className="row-between"
                style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--color-bg-subtle)' }}
              >
                <strong className="tabular text-primary" style={{ fontSize: '1.02rem' }}>
                  {formatIDR(tx.amount)}
                </strong>
                <div className="row" style={{ gap: 8 }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-expanded={previewId === tx.id}
                    onClick={() => setPreviewId(previewId === tx.id ? null : tx.id)}
                  >
                    {previewId === tx.id ? 'Tutup Bukti Bayar' : 'Berkas Bayar'}
                  </Button>
                  <Button variant="secondary" size="sm" to={`/portal/payments/${tx.id}/receipt`}>
                    Kwitansi
                  </Button>
                  {tx.status === PAYMENT_STATUS.PENDING_VERIFICATION && (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={cancelMutation.isPending}
                      onClick={() => setConfirmCancelId(tx.id)}
                    >
                      Batalkan Mandiri
                    </Button>
                  )}
                </div>
              </div>

              {previewId === tx.id && (
                <PrivateFileViewer fileUrl={tx.proofFileUrl} fallbackLabel="Bukti Pembayaran" />
              )}
            </Card>
          ))}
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
