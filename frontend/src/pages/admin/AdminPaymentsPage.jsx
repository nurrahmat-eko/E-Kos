import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decidePayment, listAdminPayments } from '@/features/payments/payments.api';
import { downloadReceiptPdf } from '@/services/fileService';
import { PAYMENT_REJECTION_REASONS, PAYMENT_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

export function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState(PAYMENT_STATUS.PENDING_VERIFICATION);
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState(null);
  const [rejectReason, setRejectReason] = useState(PAYMENT_REJECTION_REASONS[0]);
  const [feedback, setFeedback] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'payments', statusFilter, page],
    queryFn: () =>
      listAdminPayments({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        page,
        limit: 20,
      }),
    staleTime: 0,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, payload }) => decidePayment(id, payload),
    onSuccess: async () => {
      setActiveId(null);
      setFeedback({ type: 'success', text: 'Keputusan pembayaran berhasil disimpan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'leases'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const payments = data?.items ?? [];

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
          <h1 style={{ fontSize: '1.55rem' }}>Verifikasi Pembayaran Simulasi</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Target tinjauan 24 jam. Penolakan wajib memilih salah satu dari 3 alasan sah (SRS-4.4).
          </p>
        </div>

        <select
          className="select"
          style={{ width: 210 }}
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
      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat antrean pembayaran...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : payments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Tidak ada transaksi pada filter ini.</p>
        </div>
      ) : (
        <div className="stack-md">
          {payments.map((tx) => {
            const isOpen = activeId === tx.id;
            return (
              <div key={tx.id} className="card stack-sm">
                <div className="row-between">
                  <div className="stack-xs">
                    <div className="row" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
                      <strong className="font-mono">{tx.transactionCode}</strong>
                      <StatusBadge status={tx.type} />
                    </div>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {tx.user?.name} ({tx.user?.email}) ·{' '}
                      {tx.roomNumber ? `Kamar ${tx.roomNumber} · ` : ''}
                      {formatDateTimeWIB(tx.submittedAt)}
                    </span>
                  </div>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <OverdueReviewBadge show={tx.isOverdueReview} />
                    <StatusBadge status={tx.status} />
                  </div>
                </div>

                <div className="row-between">
                  <strong className="tabular text-primary" style={{ fontSize: '1.05rem' }}>
                    {formatIDR(tx.amount)}
                  </strong>
                  <div className="row" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
                    <StatusBadge status={tx.paymentMethod} />
                    <Link
                      to={`/admin/payments/${tx.id}/receipt`}
                      className="btn btn-sm btn-outline"
                    >
                      Kwitansi
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      disabled={downloadingId === tx.id}
                      onClick={() => handleDownloadPdf(tx)}
                    >
                      {downloadingId === tx.id ? 'Mengunduh...' : 'Unduh PDF'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => setActiveId(isOpen ? null : tx.id)}
                    >
                      {isOpen ? 'Tutup' : 'Periksa Bukti'}
                    </button>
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
                          <button
                            type="button"
                            disabled={decideMutation.isPending}
                            className="btn btn-secondary btn-block"
                            onClick={() =>
                              decideMutation.mutate({
                                id: tx.id,
                                payload: { status: PAYMENT_STATUS.APPROVED },
                              })
                            }
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            disabled={decideMutation.isPending}
                            className="btn btn-danger btn-block"
                            onClick={() =>
                              decideMutation.mutate({
                                id: tx.id,
                                payload: {
                                  status: PAYMENT_STATUS.REJECTED,
                                  rejectionReason: rejectReason,
                                },
                              })
                            }
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
