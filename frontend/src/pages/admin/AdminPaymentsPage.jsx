import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decidePayment, listAdminPayments } from '@/features/payments/payments.api';
import { downloadReceiptPdf } from '@/services/fileService';
import { PAYMENT_REJECTION_REASONS, PAYMENT_STATUS, PAYMENT_TYPE } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState(PAYMENT_STATUS.PENDING_VERIFICATION);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState(null);
  const [rejectReason, setRejectReason] = useState(PAYMENT_REJECTION_REASONS[0]);
  const [confirmRejectTx, setConfirmRejectTx] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'payments', statusFilter, typeFilter, page],
    queryFn: () =>
      listAdminPayments({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        ...(typeFilter !== 'ALL' ? { type: typeFilter } : {}),
        page,
        limit: 20,
      }),
    staleTime: 0,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, payload }) => decidePayment(id, payload),
    onSuccess: async () => {
      setActiveId(null);
      setConfirmRejectTx(null);
      setFeedback({ type: 'success', text: 'Keputusan pembayaran berhasil disimpan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'leases'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'bills'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
      ]);
    },
    onError: (err) => {
      setConfirmRejectTx(null);
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    },
  });

  const payments = data?.items ?? [];

  const toggleInspect = (id) => {
    setRejectReason(PAYMENT_REJECTION_REASONS[0]);
    setActiveId((prev) => (prev === id ? null : id));
  };

  const handleDownloadPdf = async (tx) => {
    setFeedback(null);
    setDownloadingId(tx.id);
    try {
      await downloadReceiptPdf(tx.id, `${tx.receiptNumber || tx.transactionCode}.pdf`);
    } catch (err) {
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Verifikasi Pembayaran
          </h1>
          <p className="text-muted">
            Target tinjauan 24 jam. Penolakan wajib memilih salah satu dari tiga alasan resmi.
          </p>
        </div>

        <div className="row" style={{ gap: 8, width: '100%', maxWidth: 420 }}>
          <select
            className="select"
            style={{ flex: 1, minWidth: 150 }}
            aria-label="Filter jenis pembayaran"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Semua Jenis</option>
            <option value={PAYMENT_TYPE.INITIAL_RENT}>Sewa Awal</option>
            <option value={PAYMENT_TYPE.RENEWAL}>Perpanjangan</option>
            <option value={PAYMENT_TYPE.SERVICE_BILL}>Tagihan Layanan</option>
          </select>
          <select
            className="select"
            style={{ flex: 1, minWidth: 165 }}
            aria-label="Filter status pembayaran"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value={PAYMENT_STATUS.PENDING_VERIFICATION}>Menunggu Verifikasi</option>
            <option value={PAYMENT_STATUS.APPROVED}>Disetujui</option>
            <option value={PAYMENT_STATUS.REJECTED}>Ditolak</option>
            <option value={PAYMENT_STATUS.CANCELLED}>Dibatalkan</option>
            <option value="ALL">Semua Status</option>
          </select>
        </div>
      </div>

      <SimulationBanner compact />
      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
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
          title="Tidak ada transaksi"
          description="Tidak ada pembayaran pada filter status dan jenis ini."
        />
      ) : (
        <div className="stack-md">
          {payments.map((tx) => {
            const isOpen = activeId === tx.id;
            return (
              <Card compact key={tx.id} style={{ gap: 10 }}>
                <div className="row-between">
                  <div className="stack-xs">
                    <div className="row" style={{ gap: 6 }}>
                      <strong className="font-mono">{tx.transactionCode}</strong>
                      <StatusBadge status={tx.type} />
                    </div>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {tx.user?.name} ({tx.user?.email}) ·{' '}
                      {tx.roomNumber ? `Kamar ${tx.roomNumber} · ` : ''}
                      {formatDateTimeWIB(tx.submittedAt)}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <OverdueReviewBadge show={tx.isOverdueReview} />
                    <StatusBadge status={tx.status} />
                  </div>
                </div>

                <div className="row-between">
                  <strong className="tabular text-primary" style={{ fontSize: '1.05rem' }}>
                    {formatIDR(tx.amount)}
                  </strong>
                  <div className="row" style={{ gap: 6 }}>
                    <StatusBadge status={tx.paymentMethod} />
                    <Button variant="secondary" size="sm" to={`/admin/payments/${tx.id}/receipt`}>
                      Kwitansi
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={downloadingId === tx.id}
                      onClick={() => handleDownloadPdf(tx)}
                    >
                      {downloadingId === tx.id ? 'Mengunduh...' : 'Unduh PDF'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      aria-expanded={isOpen}
                      onClick={() => toggleInspect(tx.id)}
                    >
                      {isOpen ? 'Tutup' : 'Periksa Bukti'}
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="grid-split" style={{ paddingTop: '0.5rem' }}>
                    <PrivateFileViewer fileUrl={tx.proofFileUrl} fallbackLabel="Bukti Pembayaran" />

                    {tx.status === PAYMENT_STATUS.PENDING_VERIFICATION && (
                      <div className="card-subtle stack-sm">
                        <label className="field">
                          <span className="field-label">Alasan Penolakan (wajib jika menolak)</span>
                          <select
                            className="select"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                          >
                            {PAYMENT_REJECTION_REASONS.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </label>
                        <div className="grid-2">
                          <Button
                            variant="selected"
                            block
                            loading={decideMutation.isPending}
                            onClick={() =>
                              decideMutation.mutate({
                                id: tx.id,
                                payload: { status: PAYMENT_STATUS.APPROVED },
                              })
                            }
                          >
                            Setujui
                          </Button>
                          <Button
                            variant="danger"
                            block
                            disabled={decideMutation.isPending}
                            onClick={() =>
                              setConfirmRejectTx({ id: tx.id, code: tx.transactionCode, reason: rejectReason })
                            }
                          >
                            Tolak
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmRejectTx)}
        title="Tolak Pembayaran?"
        message={`Transaksi ${confirmRejectTx?.code || ''} akan ditolak dengan alasan "${confirmRejectTx?.reason || ''}". Kamar atau tagihan terkait akan dilepas kembali.`}
        confirmLabel="Ya, Tolak"
        variant="danger"
        isPending={decideMutation.isPending}
        onCancel={() => setConfirmRejectTx(null)}
        onConfirm={() => {
          if (!confirmRejectTx) return;
          decideMutation.mutate({
            id: confirmRejectTx.id,
            payload: {
              status: PAYMENT_STATUS.REJECTED,
              rejectionReason: confirmRejectTx.reason,
            },
          });
        }}
      />
    </div>
  );
}
