import { useState } from 'react';
import { DEMO_REFUNDS } from '@/services/demoData';
import { REFUND_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';

export function AdminRefundsPage() {
  const [refunds, setRefunds] = useState(DEMO_REFUNDS);
  const [expandedId, setExpandedId] = useState(null);

  const transition = (id, status) => {
    setRefunds((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status, isOverdueReview: false } : r))
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Pemrosesan Refund Sewa</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Batas tinjauan 48 jam. Penolakan hanya sah untuk alasan <strong>data tujuan tidak valid</strong> (K-11). Nomor tujuan penuh hanya tampil pada layar detail pemrosesan Admin (NFR-02).
        </p>
      </div>

      <SimulationBanner compact />

      <div className="stack-md">
        {refunds.map((ref) => {
          const isOpen = expandedId === ref.id;
          return (
            <div key={ref.id} className="card stack-sm">
              <div className="row-between">
                <div className="stack-xs">
                  <strong>{ref.transactionCode} · {ref.userName} (Percobaan ke-{ref.attemptNumber})</strong>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    Diajukan: {formatDateTimeWIB(ref.submittedAt)} · Tujuan: {ref.destinationName}{' '}
                    <span className="font-mono">{ref.destinationNumberMasked}</span>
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
                <div className="card-subtle stack-sm" style={{ fontSize: '0.84rem' }}>
                  <div><strong>Alasan Penyewa:</strong> {ref.reason}</div>
                  <div>
                    <strong>Nomor Tujuan Penuh (Khusus Detail Admin):</strong>{' '}
                    <span className="font-mono">{ref.destinationNumberFull}</span> a.n.{' '}
                    <strong>{ref.destinationAccountName}</strong>
                  </div>

                  <div className="grid-3">
                    {ref.status === REFUND_STATUS.PENDING_REVIEW && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline btn-block"
                        onClick={() => transition(ref.id, REFUND_STATUS.UNDER_REVIEW)}
                      >
                        Mulai Tinjau
                      </button>
                    )}
                    {(ref.status === REFUND_STATUS.PENDING_REVIEW ||
                      ref.status === REFUND_STATUS.UNDER_REVIEW) && (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary btn-block"
                          onClick={() => transition(ref.id, REFUND_STATUS.APPROVED)}
                        >
                          Setujui Refund
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger btn-block"
                          onClick={() => transition(ref.id, REFUND_STATUS.REJECTED)}
                        >
                          Tolak (Tujuan Tidak Valid)
                        </button>
                      </>
                    )}
                    {ref.status === REFUND_STATUS.APPROVED && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary btn-block"
                        onClick={() => transition(ref.id, REFUND_STATUS.COMPLETED)}
                      >
                        Tandai Simulasi Selesai
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
