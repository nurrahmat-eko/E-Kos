import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DEMO_DISCOUNTS, DEMO_HOUSE_RULE, DEMO_ROOMS } from '@/services/demoData';
import { PAYMENT_METHOD, RENTAL_DURATIONS } from '@/constants/enums';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { FileUpload } from '@/components/ui/FileUpload';

export function CheckoutRoomPage() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialDuration = Number(searchParams.get('duration')) || 6;
  const room = DEMO_ROOMS.find((r) => r.id === roomId) || DEMO_ROOMS[0];

  const [duration, setDuration] = useState(
    RENTAL_DURATIONS.includes(initialDuration) ? initialDuration : 6
  );
  const [ruleAgreed, setRuleAgreed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [error, setError] = useState(null);

  const pricing = calculateTotalRent(
    room.roomType.monthlyPrice,
    duration,
    DEMO_DISCOUNTS[duration] || 0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    if (!ruleAgreed) {
      setError('Anda wajib menyetujui Peraturan Kos terlebih dahulu (BR-15).');
      return;
    }
    if (!proofFile) {
      setError('Bukti pembayaran simulasi wajib diunggah (JPG/PNG/PDF, maks. 5 MB).');
      return;
    }
    navigate('/portal/payments/pay-001/receipt');
  };

  return (
    <form className="stack-lg" onSubmit={handleSubmit}>
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Checkout Sewa Langsung · Kamar {room.roomNumber}</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          {room.roomType.name} · Lantai {room.floor}
        </p>
      </div>

      <SimulationBanner />

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="grid-split">
        <div className="stack-md">
          {/* 1. Periode */}
          <div className="card stack-sm">
            <strong style={{ fontSize: '0.92rem' }}>1. Pilih Periode Sewa</strong>
            <div className="segmented segmented-3">
              {RENTAL_DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDuration(m)}
                  className={`segmented-btn ${duration === m ? 'active' : ''}`}
                >
                  <div>{m} Bln</div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 500 }}>
                    {DEMO_DISCOUNTS[m] ? `Diskon ${DEMO_DISCOUNTS[m]}%` : 'Normal'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Persetujuan Peraturan Kos */}
          <div className="card stack-sm">
            <div className="row-between">
              <strong style={{ fontSize: '0.92rem' }}>
                2. Persetujuan Peraturan Kos (Versi v{DEMO_HOUSE_RULE.version})
              </strong>
              <span className="badge badge-info">Wajib (BR-15)</span>
            </div>
            <div className="card-subtle" style={{ maxHeight: 140, overflowY: 'auto', fontSize: '0.8rem' }}>
              <ol style={{ margin: 0, paddingLeft: '1.1rem' }}>
                {DEMO_HOUSE_RULE.rules.map((r, i) => (
                  <li key={i} style={{ marginBottom: '0.25rem' }}>{r}</li>
                ))}
              </ol>
            </div>
            <label className="row" style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={ruleAgreed}
                onChange={(e) => setRuleAgreed(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: 'var(--color-primary)' }}
              />
              <span>Saya telah membaca dan menyetujui Peraturan Kos versi v{DEMO_HOUSE_RULE.version}.</span>
            </label>
          </div>

          {/* 3. Metode & Unggah Bukti */}
          <div className="card stack-sm">
            <strong style={{ fontSize: '0.92rem' }}>3. Metode Simulasi & Bukti Pembayaran</strong>
            <label className="field">
              <span className="field-label">Metode Pembayaran Simulasi</span>
              <select
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
                <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
              </select>
            </label>
            <FileUpload
              label="Unggah Bukti Pembayaran Simulasi"
              file={proofFile}
              onChange={setProofFile}
              allowPdf
            />
          </div>
        </div>

        {/* Ringkasan Biaya */}
        <div className="card-lg stack-md">
          <h2 style={{ fontSize: '1.15rem' }}>Ringkasan Pembayaran</h2>
          <div className="stack-xs" style={{ fontSize: '0.86rem' }}>
            <div className="row-between">
              <span className="text-muted">Harga bulanan × {duration} bln</span>
              <span className="tabular">{formatIDR(pricing.subtotal)}</span>
            </div>
            <div className="row-between text-secondary">
              <span>Diskon ({pricing.discountPercent}%)</span>
              <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
            </div>
            <hr className="divider-dashed" />
            <div className="row-between" style={{ fontWeight: 700, fontSize: '1rem' }}>
              <span>Total Tagihan (Terkunci)</span>
              <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
            </div>
          </div>

          <p className="text-muted" style={{ fontSize: '0.78rem' }}>
            Saat dikirim, kamar otomatis menjadi <strong>Terkunci</strong> dalam satu transaksi atomik hingga Admin memverifikasi atau Anda membatalkannya secara mandiri.
          </p>

          <button type="submit" className="btn btn-primary btn-block" disabled={!ruleAgreed}>
            {ruleAgreed ? 'Kirim Pembayaran Simulasi' : 'Centang Peraturan Kos Terlebih Dahulu'}
          </button>
        </div>
      </div>
    </form>
  );
}
