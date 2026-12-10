import { useQuery } from '@tanstack/react-query';
import { getLatestHouseRule } from '@/features/rooms/rooms.api';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';

export function HouseRulesPage() {
  const { data: rule, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'house-rules', 'latest'],
    queryFn: getLatestHouseRule,
  });

  if (isLoading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ maxWidth: 780, margin: '0 auto', textAlign: 'center', padding: '2.5rem' }}>
          Memuat peraturan kos terbaru...
        </div>
      </div>
    );
  }

  if (isError || !rule) {
    return (
      <div className="container page-section">
        <div className="alert alert-danger row-between" style={{ maxWidth: 780, margin: '0 auto' }}>
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const lines = String(rule.content || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="container page-section">
      <div className="card-lg stack-md" style={{ maxWidth: 780, margin: '0 auto' }}>
        <div className="stack-xs" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="badge badge-success">Versi Aktif v{rule.version}</span>
            <a
              href="/documents/house-rules.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-outline"
            >
              Unduh PDF Peraturan
            </a>
          </div>
          <h1 style={{ fontSize: '1.75rem', marginTop: '0.35rem' }}>Peraturan & Tata Tertib Kos</h1>
          <p className="text-muted" style={{ fontSize: '0.82rem' }}>
            Diterbitkan pada {formatDateTimeWIB(rule.createdAt)}
          </p>
        </div>

        <div className="stack-sm" style={{ fontSize: '0.93rem', whiteSpace: 'pre-line' }}>
          {lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>

        <div className="card-subtle" style={{ fontSize: '0.82rem' }}>
          Persetujuan terhadap peraturan kos versi aktif ini wajib dicentang sebelum mengirim simulasi pembayaran sewa awal maupun perpanjangan masa sewa (BR-15).
        </div>
      </div>
    </div>
  );
}
