import { useState } from 'react';
import { DEMO_PAYMENTS } from '@/services/demoData';
import { PAYMENT_REJECTION_REASONS, PAYMENT_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState(DEMO_PAYMENTS);
  const [rejectReason, setRejectReason] = useState(PAYMENT_REJECTION_REASONS[0]);

  const decide = (id, status) => {
    setPayments((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              isOverdueReview: false,
              rejectionReason: status === PAYMENT_STATUS.REJECTED ? rejectReason : null,
            }
          : p
      )
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Verifikasi Pembayaran Simulasi</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Target waktu tinjauan 24 jam. Penolakan wajib memilih salah satu dari 3 alasan sah (SRS-4.4).
        </p>
      </div>

      <SimulationBanner compact />

      <div className="stack-md">
        {payments.map((tx) => (
          <div key={tx.id} className="card stack-sm">
            <div className="row-between">
              <div className="stack-xs">
                <div className="row" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
                  <strong className="font-mono">{tx.transactionCode}</strong>
                  <StatusBadge status={tx.type} />
                </div>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {tx.userName} · Kamar {tx.roomNumber} ({tx.durationMonths} bln) · {formatDateTimeWIB(tx.submittedAt)}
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
              <StatusBadge status={tx.paymentMethod} />
            </div>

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
                    className="btn btn-secondary btn-block"
                    onClick={() => decide(tx.id, PAYMENT_STATUS.APPROVED)}
                  >
                    Setujui & Aktifkan
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-block"
                    onClick={() => decide(tx.id, PAYMENT_STATUS.REJECTED)}
                  >
                    Tolak Pembayaran
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
