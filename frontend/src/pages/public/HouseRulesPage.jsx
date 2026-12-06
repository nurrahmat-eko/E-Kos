import { DEMO_HOUSE_RULE } from '@/services/demoData';
import { formatDateTimeWIB } from '@/utils/date.util';

export function HouseRulesPage() {
  return (
    <div className="container page-section">
      <div className="card-lg stack-md" style={{ maxWidth: 780, margin: '0 auto' }}>
        <div className="stack-xs" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <span className="badge badge-success">Versi Aktif v{DEMO_HOUSE_RULE.version}</span>
          </div>
          <h1 style={{ fontSize: '1.75rem', marginTop: '0.35rem' }}>Peraturan & Tata Tertib Kos</h1>
          <p className="text-muted" style={{ fontSize: '0.82rem' }}>
            Diterbitkan pada {formatDateTimeWIB(DEMO_HOUSE_RULE.publishedAt)}
          </p>
        </div>

        <ol className="stack-sm" style={{ paddingLeft: '1.25rem', margin: 0, fontSize: '0.93rem' }}>
          {DEMO_HOUSE_RULE.rules.map((rule, index) => (
            <li key={index} style={{ paddingLeft: '0.25rem' }}>
              {rule}
            </li>
          ))}
        </ol>

        <div className="card-subtle" style={{ fontSize: '0.82rem' }}>
          Persetujuan terhadap peraturan kos versi aktif ini wajib dicentang sebelum mengirim simulasi pembayaran sewa awal maupun perpanjangan masa sewa (BR-15).
        </div>
      </div>
    </div>
  );
}
