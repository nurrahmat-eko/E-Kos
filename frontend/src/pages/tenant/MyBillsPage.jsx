import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMyBills } from '@/features/bills/bills.api';
import { cancelPayment, submitServiceBillPayment } from '@/features/payments/payments.api';
import { BILL_STATUS, PAYMENT_METHOD } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { FileUpload } from '@/components/ui/FileUpload';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function MyBillsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [payingBillId, setPayingBillId] = useState(null);
  const [confirmCancelPaymentId, setConfirmCancelPaymentId] = useState(null);
  const [method, setMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bills', 'me', { page, limit: 20 }],
    queryFn: () => listMyBills({ page, limit: 20 }),
  });

  const payMutation = useMutation({
    mutationFn: ({ billId, paymentMethod, file }) =>
      submitServiceBillPayment(billId, { paymentMethod, proofFile: file }),
    onSuccess: async () => {
      setPayingBillId(null);
      setProofFile(null);
      setFeedback({
        type: 'success',
        text: 'Pembayaran tagihan simulasi berhasil dikirim dan menunggu verifikasi pengelola.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bills', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPayment,
    onSuccess: async () => {
      setConfirmCancelPaymentId(null);
      setFeedback({
        type: 'success',
        text: 'Pembayaran tagihan dibatalkan. Status tagihan dikembalikan sesuai jatuh tempo.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bills', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
      ]);
    },
    onError: (err) => {
      setConfirmCancelPaymentId(null);
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    },
  });

  const bills = data?.items ?? [];

  const togglePayBill = (billId) => {
    setProofFile(null);
    setFeedback(null);
    setPayingBillId((prev) => (prev === billId ? null : billId));
  };

  const handlePaySubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!proofFile || !payingBillId) return;
    payMutation.mutate({ billId: payingBillId, paymentMethod: method, file: proofFile });
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
          Tagihan Layanan Tambahan
        </h1>
        <p className="text-muted">
          Pembayaran tagihan layanan tidak memerlukan persetujuan ulang peraturan kos dan tetap dapat dilunasi oleh mantan penyewa.
        </p>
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
      ) : bills.length === 0 ? (
        <EmptyState
          title="Belum ada tagihan"
          description="Tagihan layanan tambahan seperti laundry atau parkir akan tampil di sini."
        />
      ) : (
        <div className="stack-sm">
          {bills.map((bill) => {
            const payable =
              bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.OVERDUE;
            const isOpen = payingBillId === bill.id;

            return (
              <Card key={bill.id} style={{ gap: 10 }}>
                <div className="row-between">
                  <div className="stack-xs">
                    <strong>
                      {bill.service?.name || 'Layanan Tambahan'} · {bill.periodLabel}
                    </strong>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      Jatuh tempo: {formatDateWIB(bill.dueDate)}
                    </span>
                  </div>
                  <StatusBadge status={bill.status} />
                </div>

                {bill.cancelReason && (
                  <div className="card-subtle" style={{ fontSize: '0.82rem' }}>
                    Alasan Pembatalan: {bill.cancelReason}
                  </div>
                )}

                <div className="row-between">
                  <strong className="tabular text-primary" style={{ fontSize: '1.02rem' }}>
                    {formatIDR(bill.amount)}
                  </strong>
                  <div className="row" style={{ gap: 8 }}>
                    {payable && (
                      <Button
                        variant={isOpen ? 'secondary' : 'primary'}
                        size="sm"
                        aria-expanded={isOpen}
                        onClick={() => togglePayBill(bill.id)}
                      >
                        {isOpen ? 'Tutup' : 'Bayar Tagihan'}
                      </Button>
                    )}
                    {bill.status === BILL_STATUS.PENDING_VERIFICATION && bill.pendingPaymentId && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          to={`/portal/payments/${bill.pendingPaymentId}/receipt`}
                        >
                          Lihat Bukti
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={cancelMutation.isPending}
                          onClick={() => setConfirmCancelPaymentId(bill.pendingPaymentId)}
                        >
                          Batalkan Pembayaran
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <form className="card-subtle stack-sm" onSubmit={handlePaySubmit}>
                    <label className="field">
                      <span className="field-label">Metode Simulasi</span>
                      <select
                        className="select"
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                      >
                        <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
                        <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
                      </select>
                    </label>
                    <FileUpload
                      label="Unggah Bukti Bayar Tagihan"
                      file={proofFile}
                      onChange={setProofFile}
                      allowPdf
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      block
                      disabled={!proofFile}
                      loading={payMutation.isPending}
                    >
                      {payMutation.isPending ? 'Mengirim...' : 'Kirim Pembayaran Tagihan'}
                    </Button>
                  </form>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmCancelPaymentId)}
        title="Batalkan Pembayaran Tagihan?"
        message="Pembayaran yang masih menunggu verifikasi akan dibatalkan dan status tagihan kembali menjadi Belum Dibayar atau Terlambat sesuai jatuh tempo."
        confirmLabel="Ya, Batalkan"
        variant="danger"
        isPending={cancelMutation.isPending}
        onCancel={() => setConfirmCancelPaymentId(null)}
        onConfirm={() => {
          if (confirmCancelPaymentId) cancelMutation.mutate(confirmCancelPaymentId);
        }}
      />
    </div>
  );
}
