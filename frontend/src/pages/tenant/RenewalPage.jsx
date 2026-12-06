import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEMO_DISCOUNTS, DEMO_HOUSE_RULE, DEMO_LEASE } from '@/services/demoData';
import { PAYMENT_METHOD, RENTAL_DURATIONS } from '@/constants/enums';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { ROUTES } from '@/routes/routePaths';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { FileUpload } from '@/components/ui/FileUpload';

export function RenewalPage() {
  const navigate = useNavigate();
  const [duration, setDuration] = useState(1);
  const [ruleAgreed, setRuleAgreed] = useState(false);
  const [method, setMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [error, setError] = useState(null);

  const pricing = calculateTotalRent(
    DEMO_LEASE.monthlyPrice,
    duration,
    DEMO_DISCOUNTS[duration] || 0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!ruleAgreed) {
      setError('Anda wajib mencentang persetujuan Peraturan Kos sebelum memperpanjang sewa (K-10).');
      return;
    }
    if (!proofFile) {
      setError('Bukti pembayaran simulasi wajib dilampirkan.');
      return;
    }
    navigate(ROUTES.PORTAL_PAYMENTS);
  };

  return (
    <form className="stack-lg" onSubmit={handleSubmit}>
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Perpanjangan Masa Sewa · Kamar {DEMO_LEASE.roomNumber}</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Tanggal akhir saat ini: <strong>{formatDateWIB(DEMO_LEASE.endDate)}</strong> · Tarif mengikuti harga & diskon terkini (BR-18).
        </p>
      </div>

      <SimulationBanner />
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="grid-split">
        <div className="card stack-md">
          <div className="stack-xs">
            <span className="field-label">Durasi Perpanjangan</span>
            <div className="segmented segmented-3">
              {RENTAL_DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDuration(m)}
                  className={`segmented-btn ${duration === m ? 'active' : ''}`}
                >
                  {m} Bulan
                </button>
              ))}
            </div>
          </div>

          <label className="row" style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
            <input
              type="checkbox"
              checked={ruleAgreed}
              onChange={(e) => setRuleAgreed(e.target.checked)}
              style={{ width: 17, height: 17, accentColor: 'var(--color-primary)' }}
            />
            <span>Saya menyetujui Peraturan Kos versi v{DEMO_HOUSE_RULE.version}.</span>
          </label>

          <label className="field">
            <span className="field-label">Metode Simulasi</span>
            <select className="select" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
              <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
            </select>
          </label>

          <FileUpload label="Unggah Bukti Bayar Perpanjangan" file={proofFile} onChange={setProofFile} allowPdf />
        </div>

        <div className="card-lg stack-md">
          <h2 style={{ fontSize: '1.15rem' }}>Rincian Perpanjangan</h2>
          <div className="stack-xs" style={{ fontSize: '0.86rem' }}>
            <div className="row-between">
              <span className="text-muted">Subtotal ({duration} bln)</span>
              <span className="tabular">{formatIDR(pricing.subtotal)}</span>
            </div>
            <div className="row-between text-secondary">
              <span>Diskon ({pricing.discountPercent}%)</span>
              <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
            </div>
            <hr className="divider-dashed" />
            <div className="row-between" style={{ fontWeight: 700, fontSize: '1rem' }}>
              <span>Total Perpanjangan</span>
              <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={!ruleAgreed}>
            Kirim Pembayaran Perpanjangan
          </button>
        </div>
      </div>
    </form>
  );
}
