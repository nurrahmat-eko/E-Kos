import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAdminRefundDetail,
  listAdminRefunds,
  updateAdminRefundStatus,
} from '@/features/refunds/refunds.api';
import { REFUND_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

function RefundDetailPanel({ refundId, onTransition, onRequestApprove, isPending }) {
  const [rejectReason, setRejectReason] = useState('Data tujuan pengembalian tidak valid.');

  const detailQuery = useQuery({
    queryKey: ['admin', 'refunds', refundId],
    queryFn: () => getAdminRefundDetail(refundId),
    enabled: Boolean(refundId),
  });

  if (detailQuery.isLoading) {
    return <Skeleton rows={2} mediaHeight={0} />;
  }

  if (detailQuery.isError) {
    return (
      <ErrorState
        title="Detail refund gagal dimuat"
        message={extractApiError(detailQuery.error).message}
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const detail = detailQuery.data;
  if (!detail) return null;

  return (
    <div className="card-subtle stack-sm" style={{ fontSize: '0.85rem' }}>
      <div><strong>Alasan Penyewa:</strong> {detail.reason}</div>
      <div>
        <strong>Nomor Tujuan Lengkap (Khusus Admin):</strong>{' '}
        <span className="font-mono" style={{ fontWeight: 700 }}>{detail.destinationNumber}</span>{' '}
        ({detail.destinationType}) a.n. <strong>{detail.destinationAccountName}</strong>
      </div>

      {(detail.status === REFUND_STATUS.PENDING_REVIEW ||
        detail.status === REFUND_STATUS.UNDER_REVIEW) && (
        <label className="field">
          <span className="field-label">Alasan Penolakan (wajib jika menolak — data tujuan tidak valid)</span>
          <input
            className="input"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </label>
      )}

      <div className="grid-3">
        {detail.status === REFUND_STATUS.PENDING_REVIEW && (
          <Button
            variant="secondary"
            size="sm"
            block
            disabled={isPending}
            onClick={() => onTransition(detail.id, { status: REFUND_STATUS.UNDER_REVIEW })}
          >
            Mulai Tinjau
          </Button>
        )}
        {(detail.status === REFUND_STATUS.PENDING_REVIEW ||
          detail.status === REFUND_STATUS.UNDER_REVIEW) && (
          <>
            <Button
              variant="selected"
              size="sm"
              block
              disabled={isPending}
              onClick={() => onRequestApprove(detail)}
            >
              Setujui Refund
            </Button>
            <Button
              variant="danger"
              size="sm"
              block
              disabled={isPending || !rejectReason.trim()}
              onClick={() =>
                onTransition(detail.id, {
                  status: REFUND_STATUS.REJECTED,
                  decisionReason: rejectReason.trim(),
                })
              }
            >
              Tolak (Tujuan Tidak Valid)
            </Button>
          </>
        )}
        {detail.status === REFUND_STATUS.APPROVED && (
          <Button
            variant="primary"
            size="sm"
            block
            disabled={isPending}
            onClick={() => onTransition(detail.id, { status: REFUND_STATUS.COMPLETED })}
          >
            Tandai Selesai
          </Button>
        )}
      </div>
    </div>
  );
}

export function AdminRefundsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [confirmApproveDetail, setConfirmApproveDetail] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const refundsQuery = useQuery({
    queryKey: ['admin', 'refunds', statusFilter, page],
    queryFn: () =>
      listAdminRefunds({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        page,
        limit: 20,
      }),
    staleTime: 0,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminRefundStatus(id, payload),
    onSuccess: async () => {
      setConfirmApproveDetail(null);
      setFeedback({ type: 'success', text: 'Status refund berhasil diperbarui.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'leases'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
      ]);
    },
    onError: (err) => {
      setConfirmApproveDetail(null);
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    },
  });

  const refunds = refundsQuery.data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Pemrosesan Refund Sewa
          </h1>
          <p className="text-muted">
            Batas tinjauan 48 jam. Nomor tujuan pada daftar disamarkan dan hanya tampil penuh saat detail dibuka.
          </p>
        </div>

        <select
          className="select"
          style={{ width: '100%', maxWidth: 210 }}
          aria-label="Filter status refund"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">Semua Status</option>
          <option value={REFUND_STATUS.PENDING_REVIEW}>Menunggu Tinjauan</option>
          <option value={REFUND_STATUS.UNDER_REVIEW}>Sedang Ditinjau</option>
          <option value={REFUND_STATUS.APPROVED}>Disetujui</option>
          <option value={REFUND_STATUS.REJECTED}>Ditolak</option>
          <option value={REFUND_STATUS.COMPLETED}>Selesai</option>
        </select>
      </div>

      <SimulationBanner compact />
      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {refundsQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : refundsQuery.isError ? (
        <ErrorState
          message={extractApiError(refundsQuery.error).message}
          onRetry={() => refundsQuery.refetch()}
        />
      ) : refunds.length === 0 ? (
        <EmptyState
          title="Tidak ada pengajuan refund"
          description="Belum ada pengajuan refund pada filter status ini."
        />
      ) : (
        <div className="stack-md">
          {refunds.map((ref) => {
            const isOpen = expandedId === ref.id;
            return (
              <Card compact key={ref.id} style={{ gap: 10 }}>
                <div className="row-between">
                  <div className="stack-xs">
                    <strong>
                      {ref.transactionCode || ref.paymentTransactionId} · {ref.user?.name} (Percobaan ke-{ref.attemptNumber})
                    </strong>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      Diajukan: {formatDateTimeWIB(ref.submittedAt)} · Tujuan: {ref.destinationType}{' '}
                      <span className="font-mono">{ref.destinationNumber}</span>
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <OverdueReviewBadge show={ref.isOverdueReview} />
                    <StatusBadge status={ref.status} />
                  </div>
                </div>

                <div className="row-between">
                  <strong className="tabular text-primary">{formatIDR(ref.amount)}</strong>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : ref.id)}
                  >
                    {isOpen ? 'Tutup Detail' : 'Proses Refund'}
                  </Button>
                </div>

                {isOpen && (
                  <RefundDetailPanel
                    refundId={ref.id}
                    isPending={statusMutation.isPending}
                    onTransition={(id, payload) => statusMutation.mutate({ id, payload })}
                    onRequestApprove={(detail) => setConfirmApproveDetail(detail)}
                  />
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={refundsQuery.data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmApproveDetail)}
        title="Setujui Pengajuan Refund?"
        message={`Menyetujui refund sebesar ${formatIDR(confirmApproveDetail?.amount || 0)} akan membatalkan sewa awal dan membebaskan kamar menjadi Tersedia (atau mengurangi durasi perpanjangan terakhir).`}
        confirmLabel="Ya, Setujui Refund"
        variant="selected"
        isPending={statusMutation.isPending}
        onCancel={() => setConfirmApproveDetail(null)}
        onConfirm={() => {
          if (!confirmApproveDetail) return;
          statusMutation.mutate({
            id: confirmApproveDetail.id,
            payload: { status: REFUND_STATUS.APPROVED },
          });
        }}
      />
    </div>
  );
}
