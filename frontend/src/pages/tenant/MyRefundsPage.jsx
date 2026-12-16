import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createRefund, listMyRefunds } from '@/features/refunds/refunds.api';
import { listMyPayments } from '@/features/payments/payments.api';
import { PAYMENT_STATUS, PAYMENT_TYPE, REFUND_DESTINATION_TYPE } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';

export function MyRefundsPage() {
  const queryClient = useQueryClient();
  const { isActiveTenant } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [paymentTransactionId, setPaymentTransactionId] = useState('');
  const [reason, setReason] = useState('');
  const [destinationType, setDestinationType] = useState(REFUND_DESTINATION_TYPE.BANK);
  const [destinationNumber, setDestinationNumber] = useState('');
  const [destinationAccountName, setDestinationAccountName] = useState('');
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const refundsQuery = useQuery({
    queryKey: ['refunds', 'me', { page: 1, limit: 50 }],
    queryFn: () => listMyRefunds({ page: 1, limit: 50 }),
  });

  const paymentsQuery = useQuery({
    queryKey: ['payments', 'me', { status: PAYMENT_STATUS.APPROVED, page: 1, limit: 50 }],
    queryFn: () => listMyPayments({ status: PAYMENT_STATUS.APPROVED, page: 1, limit: 50 }),
    enabled: isActiveTenant,
  });

  const createMutation = useMutation({
    mutationFn: createRefund,
    onSuccess: async () => {
      setShowForm(false);
      setReason('');
      setDestinationNumber('');
      setDestinationAccountName('');
      setError(null);
      setSuccessMsg('Pengajuan refund berhasil dikirim dan berstatus Menunggu Tinjauan.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['refunds', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
      ]);
    },
    onError: (err) => setError(extractApiError(err).message),
  });

  const refundablePayments = (paymentsQuery.data?.items ?? []).filter(
    (p) => p.type === PAYMENT_TYPE.INITIAL_RENT || p.type === PAYMENT_TYPE.RENEWAL
  );

  const refunds = refundsQuery.data?.items ?? [];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    const chosenTxId = paymentTransactionId || refundablePayments[0]?.id;
    if (!chosenTxId) {
      setError('Tidak ada transaksi sewa yang memenuhi syarat untuk diajukan refund.');
      return;
    }
    if (reason.trim().length < 10) {
      setError('Alasan pengajuan refund minimal 10 karakter.');
      return;
    }
    createMutation.mutate({
      paymentTransactionId: chosenTxId,
      reason: reason.trim(),
      destinationType,
      destinationNumber: destinationNumber.trim(),
      destinationAccountName: destinationAccountName.trim(),
    });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Pengajuan Refund Sewa</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Berlaku maksimal 24 jam sejak pembayaran sewa disetujui; pengajuan ulang maksimal 1x dalam 24 jam jika ditolak karena data tujuan.
          </p>
        </div>
        {isActiveTenant && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setError(null);
              setShowForm(true);
            }}
          >
            + Ajukan Refund
          </button>
        )}
      </div>

      <SimulationBanner />
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <Modal
        open={showForm && isActiveTenant}
        title="Formulir Pengajuan Refund"
        subtitle="Lengkapi alasan dan rekening tujuan pengembalian dana."
        maxWidth={600}
        onClose={() => setShowForm(false)}
      >
        <form className="stack-sm" onSubmit={handleSubmit}>
          {error && <div className="alert alert-danger">{error}</div>}

          <label className="field">
            <span className="field-label">Transaksi Sewa yang Disetujui</span>
            <select
              className="select"
              required
              value={paymentTransactionId || refundablePayments[0]?.id || ''}
              onChange={(e) => setPaymentTransactionId(e.target.value)}
            >
              {refundablePayments.length === 0 ? (
                <option value="">Tidak ada transaksi sewa yang disetujui</option>
              ) : (
                refundablePayments.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.transactionCode} · {formatIDR(p.amount)} ({formatDateTimeWIB(p.decidedAt || p.submittedAt)})
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Alasan Refund (minimal 10 karakter)</span>
            <textarea
              className="textarea"
              rows={3}
              required
              minLength={10}
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>

          <div className="grid-2">
            <label className="field">
              <span className="field-label">Metode Tujuan</span>
              <select
                className="select"
                value={destinationType}
                onChange={(e) => setDestinationType(e.target.value)}
              >
                <option value={REFUND_DESTINATION_TYPE.BANK}>Transfer Bank</option>
                <option value={REFUND_DESTINATION_TYPE.EWALLET}>Dompet Digital (E-Wallet)</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Nomor Rekening / E-Wallet (6–30 digit angka)</span>
              <input
                className="input"
                required
                pattern="[0-9]{6,30}"
                placeholder="Contoh: 8820194821"
                value={destinationNumber}
                onChange={(e) => setDestinationNumber(e.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">Nama Pemilik Rekening</span>
            <input
              className="input"
              required
              minLength={2}
              maxLength={100}
              value={destinationAccountName}
              onChange={(e) => setDestinationAccountName(e.target.value)}
            />
          </label>

          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Refund'}
            </button>
          </div>
        </form>
      </Modal>

      {refundsQuery.isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat riwayat refund...</div>
      ) : refundsQuery.isError ? (
        <div className="alert alert-danger">{extractApiError(refundsQuery.error).message}</div>
      ) : refunds.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Belum ada pengajuan refund.</p>
        </div>
      ) : (
        <div className="stack-sm">
          {refunds.map((ref) => (
            <div key={ref.id} className="card stack-sm">
              <div className="row-between">
                <div className="stack-xs">
                  <strong>
                    {ref.transactionCode || ref.paymentTransactionId} · Percobaan ke-{ref.attemptNumber}
                  </strong>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    Diajukan: {formatDateTimeWIB(ref.submittedAt)}
                  </span>
                </div>
                <StatusBadge status={ref.status} />
              </div>

              <p className="text-muted" style={{ fontSize: '0.84rem' }}>{ref.reason}</p>

              {ref.decisionReason && (
                <div className="alert alert-warning" style={{ padding: '0.55rem 0.85rem' }}>
                  Catatan Keputusan Admin: <strong>{ref.decisionReason}</strong>
                </div>
              )}

              <div className="row-between" style={{ fontSize: '0.83rem' }}>
                <span>
                  Tujuan: <strong>{ref.destinationType}</strong> ·{' '}
                  <span className="font-mono">{ref.destinationNumber}</span> ({ref.destinationAccountName})
                </span>
                <strong className="tabular text-primary">{formatIDR(ref.amount)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
