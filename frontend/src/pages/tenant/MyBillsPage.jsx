import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMyBills } from '@/features/bills/bills.api';
import { cancelPayment, submitServiceBillPayment } from '@/features/payments/payments.api';
import { BILL_STATUS, PAYMENT_METHOD } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { FileUpload } from '@/components/ui/FileUpload';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

export function MyBillsPage() {
  const queryClient = useQueryClient();
  const [payingBillId, setPayingBillId] = useState(null);
  const [confirmCancelPaymentId, setConfirmCancelPaymentId] = useState(null);
  const [method, setMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['bills', 'me', { page: 1, limit: 50 }],
    queryFn: () => listMyBills({ page: 1, limit: 50 }),
  });

  const payMutation = useMutation({
    mutationFn: ({ billId, paymentMethod, file }) =>
      submitServiceBillPayment(billId, { paymentMethod, proofFile: file }),
    onSuccess: async () => {
      setPayingBillId(null);
      setProofFile(null);
      setFeedback({
        type: 'success',
        text: 'Pembayaran tagihan berhasil dikirim dan menunggu verifikasi Admin.',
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
  const payingBill = bills.find((b) => b.id === payingBillId) || null;

  const handlePaySubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!proofFile || !payingBillId) return;
    payMutation.mutate({ billId: payingBillId, paymentMethod: method, file: proofFile });
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Tagihan Layanan Tambahan</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Pembayaran tagihan layanan tidak memerlukan persetujuan peraturan kos dan tetap dapat dilunasi mantan penyewa.
        </p>
      </div>

      <SimulationBanner compact />
      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat daftar tagihan...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : bills.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Belum ada tagihan layanan tambahan.</p>
        </div>
      ) : (
        <div className="stack-sm">
          {bills.map((bill) => {
            const payable =
              bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.OVERDUE;
            return (
              <div key={bill.id} className="card stack-sm">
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
                  <div className="card-subtle" style={{ fontSize: '0.8rem' }}>
                    Alasan Pembatalan: {bill.cancelReason}
                  </div>
                )}

                <div className="row-between">
                  <strong className="tabular text-primary" style={{ fontSize: '1rem' }}>
                    {formatIDR(bill.amount)}
                  </strong>
                  <div className="row" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
                    {payable && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          setFeedback(null);
                          setProofFile(null);
                          setPayingBillId(bill.id);
                        }}
                      >
                        Bayar Tagihan
                      </button>
                    )}
                    {bill.status === BILL_STATUS.PENDING_VERIFICATION && bill.pendingPaymentId && (
                      <>
                        <Link
                          to={`/portal/payments/${bill.pendingPaymentId}/receipt`}
                          className="btn btn-sm btn-outline"
                        >
                          Lihat Bukti
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          disabled={cancelMutation.isPending}
                          onClick={() => setConfirmCancelPaymentId(bill.pendingPaymentId)}
                        >
                          Batalkan Pembayaran
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(payingBill)}
        title={payingBill ? `Bayar ${payingBill.service?.name || 'Tagihan Layanan'}` : 'Bayar Tagihan'}
        subtitle={
          payingBill
            ? `Periode ${payingBill.periodLabel} · Total ${formatIDR(payingBill.amount)}`
            : undefined
        }
        onClose={() => {
          setPayingBillId(null);
          setProofFile(null);
        }}
      >
        <form className="stack-sm" onSubmit={handlePaySubmit}>
          <label className="field">
            <span className="field-label">Metode Pembayaran</span>
            <select className="select" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank</option>
              <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital</option>
            </select>
          </label>
          <FileUpload
            label="Unggah Bukti Bayar Tagihan"
            file={proofFile}
            onChange={setProofFile}
            allowPdf
          />
          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setPayingBillId(null);
                setProofFile(null);
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={!proofFile || payMutation.isPending}
            >
              {payMutation.isPending ? 'Mengirim...' : 'Kirim Pembayaran'}
            </button>
          </div>
        </form>
      </Modal>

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
