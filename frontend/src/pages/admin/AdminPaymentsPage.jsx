import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decidePayment, listAdminPayments } from '@/features/payments/payments.api';
import { downloadReceiptPdf } from '@/services/fileService';
import {
  PAYMENT_REJECTION_REASONS,
  PAYMENT_STATUS,
  PAYMENT_TYPE,
  STATUS_META,
} from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { AdminQueueTabs } from '@/components/layout/AdminQueueTabs';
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
    <div className="rk-stack">
      <AdminQueueTabs active="payments" />

      <div className="rk-grid-2">
        <select
          className="rk-select"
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
          className="rk-select"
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

      <SimulationBanner compact />
      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />
      ) : payments.length === 0 ? (
        <EmptyState
          title="Tidak ada transaksi"
          description="Tidak ada pembayaran pada filter status dan jenis ini."
        />
      ) : (
        <div className="rk-stack">
          {payments.map((tx) => {
            const isOpen = activeId === tx.id;
            return (
              <Card key={tx.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>
                    {STATUS_META[tx.type]?.label || tx.type}
                    {tx.roomNumber ? ` · Kamar ${tx.roomNumber}` : ''}
                  </strong>
                  <div className="rk-inline" style={{ gap: 6 }}>
                    <OverdueReviewBadge show={tx.isOverdueReview} />
                    <StatusBadge status={tx.status} />
                  </div>
                </div>

                <p className="text-muted">
                  <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                    {formatIDR(tx.amount)}
                  </strong>{' '}
                  · {tx.user?.name} · {formatDateTimeWIB(tx.submittedAt)}
                </p>

                <span className="text-muted font-mono" style={{ fontSize: '0.75rem' }}>
                  {tx.transactionCode} · {STATUS_META[tx.paymentMethod]?.label || tx.paymentMethod}
                </span>

                <div className="rk-grid-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    block
                    aria-expanded={isOpen}
                    onClick={() => toggleInspect(tx.id)}
                  >
                    {isOpen ? 'Tutup bukti' : 'Periksa bukti'}
                  </Button>
                  <Button variant="secondary" size="sm" block to={`/admin/payments/${tx.id}/receipt`}>
                    Kwitansi
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  block
                  loading={downloadingId === tx.id}
                  onClick={() => handleDownloadPdf(tx)}
                >
                  {downloadingId === tx.id ? 'Mengunduh...' : 'Unduh PDF'}
                </Button>

                {isOpen && (
                  <div className="rk-grid-split" style={{ paddingTop: 6 }}>
                    <PrivateFileViewer fileUrl={tx.proofFileUrl} fallbackLabel="Bukti Pembayaran" />

                    {tx.status === PAYMENT_STATUS.PENDING_VERIFICATION && (
                      <div className="rk-subcard rk-stack-sm">
                        <label className="rk-field">
                          <span className="rk-field-label">Alasan penolakan</span>
                          <select
                            className="rk-select"
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                          >
                            {PAYMENT_REJECTION_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="rk-grid-2">
                          <Button
                            variant="primary"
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
                            variant="secondary"
                            block
                            disabled={decideMutation.isPending}
                            onClick={() =>
                              setConfirmRejectTx({
                                id: tx.id,
                                code: tx.transactionCode,
                                reason: rejectReason,
                              })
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
