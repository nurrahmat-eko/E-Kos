import { Link } from 'react-router-dom';
import { DEMO_LEASE } from '@/services/demoData';
import { ROUTES } from '@/routes/routePaths';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function MyLeasePage() {
  const daysLeft = getDaysRemaining(DEMO_LEASE.endDate);

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Masa Sewa Saya</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Perhitungan masa sewa menggunakan bulan kalender penuh pada zona waktu WIB (BR-02).
          </p>
        </div>
        <Link to={ROUTES.PORTAL_RENEWAL} className="btn btn-primary btn-sm">
          Perpanjang Sewa
        </Link>
      </div>

      <div className="card-lg stack-md">
        <div className="row-between">
          <div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>{DEMO_LEASE.roomType}</div>
            <h2 style={{ fontSize: '1.4rem' }}>Kamar {DEMO_LEASE.roomNumber}</h2>
          </div>
          <div className="row" style={{ gap: '0.4rem' }}>
            {DEMO_LEASE.isManual && <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />}
            <StatusBadge status={DEMO_LEASE.status} />
          </div>
        </div>

        <div className="grid-3">
          <div className="card-subtle stack-xs">
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Mulai</span>
            <strong>{formatDateWIB(DEMO_LEASE.startDate)}</strong>
          </div>
          <div className="card-subtle stack-xs">
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Akhir (23:59 WIB)</span>
            <strong>{formatDateWIB(DEMO_LEASE.endDate)}</strong>
          </div>
          <div className="card-subtle stack-xs">
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>Akumulasi Durasi</span>
            <strong>{DEMO_LEASE.accumulatedMonths} Bulan ({daysLeft} hari tersisa)</strong>
          </div>
        </div>

        <div className="alert alert-info">
          Perpanjangan tetap diizinkan meskipun dokumen identitas Anda sedang diminta pembaruan oleh Admin (BR-08), selama tidak ada transaksi perpanjangan pending atau refund aktif.
        </div>
      </div>
    </div>
  );
}
