import { Link, useParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { DEMO_PAYMENTS } from '@/services/demoData';
import { STATUS_META } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function ReceiptPage() {
  const { id } = useParams();
  const tx = DEMO_PAYMENTS.find((p) => p.id === id) || DEMO_PAYMENTS[0];

  return (
    <div className="stack-md">
      <div className="row-between no-print">
        <Link to={ROUTES.PORTAL_PAYMENTS} className="row text-primary" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Kembali ke Transaksi
        </Link>
        <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
          <Printer size={15} /> Cetak / Simpan PDF
        </button>
      </div>

      <article className="receipt-paper stack-md">
        <div className="row-between">
          <div>
            <h1 style={{ fontSize: '1.35rem' }}>E-Kos — Bukti Transaksi</h1>
            <div className="text-muted font-mono" style={{ fontSize: '0.8rem' }}>
              {tx.receiptNumber}
            </div>
          </div>
          <StatusBadge status={tx.status} />
        </div>

        <div
          style={{
            textAlign: 'center',
            padding: '0.55rem',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--color-warning-bg)',
            color: '#7c4a10',
            fontWeight: 700,
            fontSize: '0.78rem',
            letterSpacing: '0.04em',
          }}
        >
          TRANSAKSI SIMULASI (MVP) — BUKAN TRANSAKSI UANG SUNGGUHAN
        </div>

        <hr className="divider-dashed" />

        <div className="stack-xs" style={{ fontSize: '0.88rem' }}>
          <div className="row-between">
            <span className="text-muted">Kode Transaksi</span>
            <strong className="font-mono">{tx.transactionCode}</strong>
          </div>
          <div className="row-between">
            <span className="text-muted">Nama Pengguna</span>
            <strong>{tx.userName}</strong>
          </div>
          <div className="row-between">
            <span className="text-muted">Waktu Pencatatan</span>
            <span>{formatDateTimeWIB(tx.submittedAt)}</span>
          </div>
          <div className="row-between">
            <span className="text-muted">Jenis Transaksi</span>
            <span>{STATUS_META[tx.type]?.label || tx.type}</span>
          </div>
          <div className="row-between">
            <span className="text-muted">Keterangan</span>
            <span>Kamar {tx.roomNumber} · {tx.durationMonths} Bulan</span>
          </div>
          <div className="row-between">
            <span className="text-muted">Metode Pembayaran</span>
            <span>{STATUS_META[tx.paymentMethod]?.label || tx.paymentMethod}</span>
          </div>
        </div>

        <hr className="divider-dashed" />

        <div className="row-between" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
          <span>Nominal Total (IDR)</span>
          <span className="tabular text-primary">{formatIDR(tx.amount)}</span>
        </div>
      </article>
    </div>
  );
}
