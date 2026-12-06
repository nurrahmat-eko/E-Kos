import { useState } from 'react';
import { DEMO_REFUNDS } from '@/services/demoData';
import { REFUND_DESTINATION_TYPE } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB, maskAccountNumber } from '@/utils/date.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function MyRefundsPage() {
  const { isActiveTenant } = useAuth();
  const [refunds, setRefunds] = useState(DEMO_REFUNDS);
  const [showForm, setShowForm] = useState(false);
  const [reason, setReason] = useState('');
  const [destType, setDestType] = useState(REFUND_DESTINATION_TYPE.BANK);
  const [destNumber, setDestNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    if (reason.trim().length < 10) {
      setError('Alasan pengajuan refund minimal 10 karakter (SRS-7.1).');
      return;
    }
    setRefunds((prev) => [
      {
        id: `ref-${Date.now()}`,
        transactionCode: 'TRX-REN-44210',
        attemptNumber: 1,
        reason,
        destinationType: destType,
        destinationName: destType === 'BANK' ? 'Transfer Bank' : 'E-Wallet',
        destinationNumberMasked: maskAccountNumber(destNumber),
        destinationAccountName: accountName,
        amount: 9405000,
        status: 'PENDING_REVIEW',
        submittedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setShowForm(false);
    setReason('');
    setDestNumber('');
    setAccountName('');
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Pengajuan Refund Sewa</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Berlaku maksimal 24 jam sejak pembayaran sewa disetujui; pengajuan ulang maksimal 1x jika ditolak karena data tujuan (BR-14).
          </p>
        </div>
        {isActiveTenant && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Tutup Formulir' : '+ Ajukan Refund'}
          </button>
        )}
      </div>

      <SimulationBanner />

      {showForm && isActiveTenant && (
        <form className="card stack-sm" onSubmit={handleSubmit}>
          <h2 style={{ fontSize: '1.1rem' }}>Formulir Pengajuan Refund</h2>
          {error && <div className="alert alert-danger">{error}</div>}
          <label className="field">
            <span className="field-label">Alasan Refund (minimal 10 karakter)</span>
            <textarea
              className="textarea"
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Metode Tujuan</span>
              <select className="select" value={destType} onChange={(e) => setDestType(e.target.value)}>
                <option value={REFUND_DESTINATION_TYPE.BANK}>Transfer Bank</option>
                <option value={REFUND_DESTINATION_TYPE.EWALLET}>Dompet Digital (E-Wallet)</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Nomor Rekening / E-Wallet</span>
              <input
                className="input"
                required
                minLength={6}
                maxLength={30}
                value={destNumber}
                onChange={(e) => setDestNumber(e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span className="field-label">Nama Pemilik Rekening</span>
            <input
              className="input"
              required
              minLength={2}
              maxLength={100}
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-block">
            Kirim Pengajuan Refund
          </button>
        </form>
      )}

      <div className="stack-sm">
        {refunds.map((ref) => (
          <div key={ref.id} className="card stack-sm">
            <div className="row-between">
              <div className="stack-xs">
                <strong>{ref.transactionCode} · Percobaan ke-{ref.attemptNumber}</strong>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  Diajukan: {formatDateTimeWIB(ref.submittedAt)}
                </span>
              </div>
              <StatusBadge status={ref.status} />
            </div>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>{ref.reason}</p>
            <div className="row-between" style={{ fontSize: '0.83rem' }}>
              <span>
                Tujuan: <strong>{ref.destinationName}</strong> ·{' '}
                <span className="font-mono">{ref.destinationNumberMasked}</span> (Masked · NFR-02)
              </span>
              <strong className="tabular text-primary">{formatIDR(ref.amount)}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
