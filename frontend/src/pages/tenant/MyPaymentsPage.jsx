import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DEMO_PAYMENTS } from '@/services/demoData';
import { PAYMENT_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';

export function MyPaymentsPage() {
  const [payments, setPayments] = useState(DEMO_PAYMENTS);
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filtered = payments.filter((p) => typeFilter === 'ALL' || p.type === typeFilter);

  const handleCancel = (id) => {
    setPayments((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: PAYMENT_STATUS.CANCELLED } : p))
    );
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Riwayat Transaksi & Bukti</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Seluruh percobaan pembayaran tetap tersimpan permanen. Transaksi Menunggu Verifikasi dapat dibatalkan mandiri (BR-12).
          </p>
        </div>

        <select
          className="select"
          style={{ width: 190 }}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter jenis transaksi"
        >
          <option value="ALL">Semua Jenis</option>
          <option value="INITIAL_RENT">Sewa Awal</option>
          <option value="RENEWAL">Perpanjangan</option>
          <option value="SERVICE_BILL">Tagihan Layanan</option>
        </select>
      </div>

      <SimulationBanner compact />

      <div className="stack-sm">
        {filtered.map((tx) => (
          <div key={tx.id} className="card stack-sm">
            <div className="row-between">
              <div className="stack-xs">
                <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong className="font-mono">{tx.transactionCode}</strong>
                  <StatusBadge status={tx.type} />
                </div>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  Kamar {tx.roomNumber} ({tx.durationMonths} bln) · {formatDateTimeWIB(tx.submittedAt)}
                </span>
              </div>
              <StatusBadge status={tx.status} />
            </div>

            <div className="row-between" style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--color-bg-subtle)' }}>
              <strong className="tabular text-primary" style={{ fontSize: '1rem' }}>
                {formatIDR(tx.amount)}
              </strong>
              <div className="row" style={{ gap: '0.5rem' }}>
                <Link to={`/portal/payments/${tx.id}/receipt`} className="btn btn-sm btn-outline">
                  Lihat Bukti
                </Link>
                {tx.status === PAYMENT_STATUS.PENDING_VERIFICATION && (
                  <button
                    type="button"
                    onClick={() => handleCancel(tx.id)}
                    className="btn btn-sm btn-danger"
                  >
                    Batalkan Mandiri
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
