import { useState } from 'react';
import { DEMO_DISCOUNTS } from '@/services/demoData';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';

const INITIAL_TYPES = [
  { id: 'rt-standard', name: 'Standard Minimalis', monthlyPrice: 1250000 },
  { id: 'rt-deluxe', name: 'Deluxe Kayu Hangat', monthlyPrice: 1650000 },
  { id: 'rt-studio', name: 'Studio Balkon Sage', monthlyPrice: 2100000 },
];

export function AdminPricingPage() {
  const [prices, setPrices] = useState(INITIAL_TYPES);
  const [disc6, setDisc6] = useState(DEMO_DISCOUNTS[6]);
  const [disc12, setDisc12] = useState(DEMO_DISCOUNTS[12]);
  const [savedNotice, setSavedNotice] = useState(false);

  const updatePrice = (id, val) => {
    setPrices((prev) =>
      prev.map((p) => (p.id === id ? { ...p, monthlyPrice: Math.max(0, Number(val) || 0) } : p))
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Harga Bulanan & Diskon Periode</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Nominal disimpan sebagai bilangan bulat Rupiah (BR-03). Perubahan hanya berlaku untuk transaksi baru dan tercatat di AuditLog.
        </p>
      </div>

      {savedNotice && (
        <div className="alert alert-success">Pengaturan harga dan diskon berhasil diperbarui.</div>
      )}

      <div className="grid-2">
        <div className="card stack-sm">
          <h2 style={{ fontSize: '1.1rem' }}>Harga Bulanan per Tipe</h2>
          {prices.map((item) => (
            <label key={item.id} className="field">
              <span className="field-label">{item.name}</span>
              <input
                type="number"
                min={100000}
                step={50000}
                className="input tabular"
                value={item.monthlyPrice}
                onChange={(e) => updatePrice(item.id, e.target.value)}
              />
            </label>
          ))}
        </div>

        <div className="card stack-sm">
          <h2 style={{ fontSize: '1.1rem' }}>Diskon Sewa Jangka Panjang (%)</h2>
          <label className="field">
            <span className="field-label">Diskon Periode 6 Bulan (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              className="input tabular"
              value={disc6}
              onChange={(e) => setDisc6(Number(e.target.value) || 0)}
            />
          </label>
          <label className="field">
            <span className="field-label">Diskon Periode 12 Bulan (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              className="input tabular"
              value={disc12}
              onChange={(e) => setDisc12(Number(e.target.value) || 0)}
            />
          </label>
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => setSavedNotice(true)}
          >
            Simpan Harga & Diskon
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Tipe Kamar</th>
              <th>1 Bulan</th>
              <th>6 Bulan (-{disc6}%)</th>
              <th>12 Bulan (-{disc12}%)</th>
            </tr>
          </thead>
          <tbody>
            {prices.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.name}</strong></td>
                <td className="tabular">{formatIDR(calculateTotalRent(p.monthlyPrice, 1, 0).total)}</td>
                <td className="tabular">{formatIDR(calculateTotalRent(p.monthlyPrice, 6, disc6).total)}</td>
                <td className="tabular text-primary" style={{ fontWeight: 700 }}>
                  {formatIDR(calculateTotalRent(p.monthlyPrice, 12, disc12).total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
