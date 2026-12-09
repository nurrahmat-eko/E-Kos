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
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';

function RefundDetailPanel({ refundId, onTransition, isPending }) {
  const [rejectReason, setRejectReason] = useState('Data tujuan pengembalian tidak valid.');

  const detailQuery = useQuery({
    queryKey: ['admin', 'refunds', refundId],
    queryFn: () => getAdminRefundDetail(refundId),
    enabled: Boolean(refundId),
  });

  if (detailQuery.isLoading) {
    return <div className="card-subtle" style={{ fontSize: '0.82rem' }}>Memuat detail nomor tujuan refund...</div>;
  }

  const detail = detailQuery.data;
  if (!detail) return null;

  return (
    <div className="card-subtle stack-sm" style={{ fontSize: '0.84rem' }}>
      <div><strong>Alasan Penyewa:</strong> {detail.reason}</div>
      <div>
        <strong>Nomor Tujuan Penuh (Khusus Detail Admin):</strong>{' '}
        <span className="font-mono" style={{ fontWeight: 700 }}>{detail.destinationNumber}</span>{' '}
        ({detail.destinationType}) a.n. <strong>{detail.destinationAccountName}</strong>
      </div>

      {(detail.status === REFUND_STATUS.PENDING_REVIEW ||
        detail.status === REFUND_STATUS.UNDER_REVIEW) && (
        <label className="field">
          <span className="field-label">Alasan Penolakan (wajib jika menolak — hanya data tujuan tidak valid)</span>
          <input
            className="input"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </label>
      )}

      <div className="grid-3">
        {detail.status === REFUND_STATUS.PENDING_REVIEW && (
          <button
            type="button"
            disabled={isPending}
            className="btn btn-sm btn-outline btn-block"
            onClick={() => onTransition(detail.id, { status: REFUND_STATUS.UNDER_REVIEW })}
          >
            Mulai Tinjau
          </button>
        )}
        {(detail.status === REFUND_STATUS.PENDING_REVIEW ||
          detail.status === REFUND_STATUS.UNDER_REVIEW) && (
          <>
            <button
              type="button"
              disabled={isPending}
              className="btn btn-sm btn-secondary btn-block"
              onClick={() => onTransition(detail.id, { status: REFUND_STATUS.APPROVED })}
            >
              Setujui Refund
            </button>
            <button
              type="button"
              disabled={isPending || !rejectReason.trim()}
              className="btn btn-sm btn-danger btn-block"
              onClick={() =>
                onTransition(detail.id, {
                  status: REFUND_STATUS.REJECTED,
                  decisionReason: rejectReason.trim(),
                })
              }
            >
              Tolak (Tujuan Tidak Valid)
            </button>
          </>
        )}
        {detail.status === REFUND_STATUS.APPROVED && (
          <button
            type="button"
            disabled={isPending}
            className="btn btn-sm btn-primary btn-block"
            onClick={() => onTransition(detail.id, { status: REFUND_STATUS.COMPLETED })}
          >
            Tandai Simulasi Selesai
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminRefundsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const refundsQuery = useQuery({
    queryKey: ['admin', 'refunds', statusFilter],
    queryFn: () =>
      listAdminRefunds({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        page: 1,
        limit: 50,
      }),
    staleTime: 0,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminRefundStatus(id, payload),
    onSuccess: async () => {
      setFeedback({ type: 'success', text: 'Status refund berhasil diperbarui.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'leases'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const refunds = refundsQuery.data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Pemrosesan Refund Sewa</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Batas tinjauan 48 jam. Nomor tujuan pada daftar di-masking dan hanya tampil penuh saat detail dibuka (NFR-02).
          </p>
        </div>

        <select
          className="select"
          style={{ width: 200 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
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
      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {refundsQuery.isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat antrean refund...</div>
      ) : refunds.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Tidak ada pengajuan refund.</p>
        </div>
      ) : (
        <div className="stack-md">
          {refunds.map((ref) => {
            const isOpen = expandedId === ref.id;
            return (
              <div key={ref.id} className="card stack-sm">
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
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <OverdueReviewBadge show={ref.isOverdueReview} />
                    <StatusBadge status={ref.status} />
                  </div>
                </div>

                <div className="row-between">
                  <strong className="tabular text-primary">{formatIDR(ref.amount)}</strong>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setExpandedId(isOpen ? null : ref.id)}
                  >
                    {isOpen ? 'Tutup Detail' : 'Proses Refund'}
                  </button>
                </div>

                {isOpen && (
                  <RefundDetailPanel
                    refundId={ref.id}
                    isPending={statusMutation.isPending}
                    onTransition={(id, payload) => statusMutation.mutate({ id, payload })}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
