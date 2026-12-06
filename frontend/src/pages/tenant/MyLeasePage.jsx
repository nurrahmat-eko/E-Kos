import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMyLeases } from '@/features/leases/leases.api';
import { ROUTES } from '@/routes/routePaths';
import { formatDateWIB, getDaysRemaining } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function MyLeasePage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['leases', 'me'],
    queryFn: getMyLeases,
  });

  if (isLoading) {
    return <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat informasi masa sewa...</div>;
  }

  if (isError) {
    return (
      <div className="alert alert-danger row-between">
        <span>{extractApiError(error).message}</span>
        <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
          Coba Lagi
        </button>
      </div>
    );
  }

  const active = data?.active || null;
  const history = data?.history || [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Masa Sewa Saya</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Perhitungan masa sewa menggunakan bulan kalender penuh pada zona waktu WIB (BR-02).
          </p>
        </div>
        {active && (
          <Link to={ROUTES.PORTAL_RENEWAL} className="btn btn-primary btn-sm">
            Perpanjang Sewa
          </Link>
        )}
      </div>

      {active ? (
        <div className="card-lg stack-md">
          <div className="row-between">
            <div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                {active.room?.roomType?.name || 'Kamar Huni'}
              </div>
              <h2 style={{ fontSize: '1.4rem' }}>Kamar {active.room?.roomNumber}</h2>
            </div>
            <div className="row" style={{ gap: '0.4rem' }}>
              {active.isManual && (
                <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
              )}
              <StatusBadge status={active.status} />
            </div>
          </div>

          <div className="grid-3">
            <div className="card-subtle stack-xs">
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Mulai</span>
              <strong>{formatDateWIB(active.startDate)}</strong>
            </div>
            <div className="card-subtle stack-xs">
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Tanggal Akhir (23:59 WIB)</span>
              <strong>{formatDateWIB(active.endDate)}</strong>
            </div>
            <div className="card-subtle stack-xs">
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>Akumulasi Durasi</span>
              <strong>
                {active.accumulatedMonths} Bulan ({getDaysRemaining(active.endDate)} hari tersisa)
              </strong>
            </div>
          </div>

          {active.renewals?.length > 0 && (
            <div className="stack-xs">
              <strong style={{ fontSize: '0.88rem' }}>Riwayat Perpanjangan</strong>
              {active.renewals.map((r) => (
                <div key={r.id} className="card-subtle row-between" style={{ fontSize: '0.82rem' }}>
                  <span>
                    +{r.durationMonths} bln ({formatDateWIB(r.previousEndDate)} → {formatDateWIB(r.newEndDate)})
                  </span>
                  {r.isRefunded && <span className="badge badge-danger">Di-refund</span>}
                </div>
              ))}
            </div>
          )}

          <div className="alert alert-info">
            Perpanjangan tetap diizinkan meskipun dokumen identitas Anda sedang diminta pembaruan oleh Admin (BR-08), selama tidak ada transaksi perpanjangan pending atau refund aktif.
          </div>
        </div>
      ) : (
        <div className="card stack-sm" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Anda saat ini tidak memiliki masa sewa aktif.</p>
          <div>
            <Link to={ROUTES.ROOMS} className="btn btn-primary btn-sm">Jelajahi Kamar Tersedia</Link>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="stack-sm">
          <h2 style={{ fontSize: '1.15rem' }}>Riwayat Sewa Terdahulu</h2>
          {history.map((item) => (
            <div key={item.id} className="card row-between">
              <div className="stack-xs">
                <strong>Kamar {item.room?.roomNumber} · {item.room?.roomType?.name}</strong>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {formatDateWIB(item.startDate)} – {formatDateWIB(item.endDate)}
                </span>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
