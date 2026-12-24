import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMyBills } from '@/features/bills/bills.api';
import { cancelPayment, submitServiceBillPayment } from '@/features/payments/payments.api';
import { BILL_STATUS, PAYMENT_METHOD } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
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
    <div className="rk-stack">
      <div className="rk-grid-2" role="tablist" aria-label="Tampilan tagihan dan riwayat">
        <Button variant="selected" size="sm" block to={ROUTES.PORTAL_BILLS}>
          Tagihan
        </Button>
        <Button variant="secondary" size="sm" block to={ROUTES.PORTAL_PAYMENTS}>
          Riwayat
        </Button>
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
      ) : bills.length === 0 ? (
        <EmptyState
          title="Belum ada tagihan"
          description="Tagihan layanan tambahan seperti laundry atau listrik akan tampil di sini."
        />
      ) : (
        <div className="rk-stack">
          {bills.map((bill) => {
            const payable =
              bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.OVERDUE;
            const isOpen = payingBillId === bill.id;

            return (
              <Card key={bill.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>
                    {bill.service?.name || 'Layanan Tambahan'} · {bill.periodLabel}
                  </strong>
                  <StatusBadge status={bill.status} />
                </div>

                <p className="text-muted">
                  <strong className="tabular" style={{ color: 'var(--color-text)' }}>
                    {formatIDR(bill.amount)}
                  </strong>{' '}
                  · jatuh tempo {formatDateWIB(bill.dueDate)}
                </p>

                {bill.cancelReason && (
                  <div className="rk-subcard" style={{ fontSize: '0.8125rem' }}>
                    Alasan Pembatalan: {bill.cancelReason}
                  </div>
                )}

                {payable && (
                  <Button
                    variant={isOpen ? 'secondary' : 'primary'}
                    block
                    aria-expanded={isOpen}
                    onClick={() => togglePayBill(bill.id)}
                  >
                    {isOpen ? 'Tutup form' : 'Bayar'}
                  </Button>
                )}

                {bill.status === BILL_STATUS.PENDING_VERIFICATION && bill.pendingPaymentId && (
                  <div className="rk-grid-2">
                    <Button
                      variant="primary"
                      size="sm"
                      block
                      to={`/portal/payments/${bill.pendingPaymentId}/receipt`}
                    >
                      Lihat bukti
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      block
                      disabled={cancelMutation.isPending}
                      onClick={() => setConfirmCancelPaymentId(bill.pendingPaymentId)}
                    >
                      Batalkan
                    </Button>
                  </div>
                )}

                {isOpen && (
                  <form className="rk-subcard rk-stack-sm" onSubmit={handlePaySubmit}>
                    <label className="rk-field">
                      <span className="rk-field-label">Metode bayar</span>
                      <select
                        className="rk-select"
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                      >
                        <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer bank</option>
                        <option value={PAYMENT_METHOD.EWALLET}>E-wallet</option>
                      </select>
                    </label>
                    <FileUpload
                      label="Unggah bukti bayar"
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
                      {payMutation.isPending ? 'Mengirim...' : 'Kirim bukti pembayaran'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      block
                      onClick={() => togglePayBill(bill.id)}
                    >
                      Batal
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
