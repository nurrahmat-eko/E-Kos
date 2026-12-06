import { useState } from 'react';
import { DEMO_BILLS } from '@/services/demoData';
import { BILL_STATUS, PAYMENT_METHOD } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { FileUpload } from '@/components/ui/FileUpload';

export function MyBillsPage() {
  const [bills, setBills] = useState(DEMO_BILLS);
  const [payingBillId, setPayingBillId] = useState(null);
  const [method, setMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);

  const handlePaySubmit = (e) => {
    e.preventDefault();
    if (!proofFile) return;
    setBills((prev) =>
      prev.map((b) =>
        b.id === payingBillId ? { ...b, status: BILL_STATUS.PENDING_VERIFICATION } : b
      )
    );
    setPayingBillId(null);
    setProofFile(null);
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Tagihan Layanan Tambahan</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Pembayaran tagihan layanan (seperti Wi-Fi) tidak memerlukan centang peraturan kos (K-10) dan tetap dapat dilunasi mantan penyewa.
        </p>
      </div>

      <SimulationBanner compact />

      <div className="stack-sm">
        {bills.map((bill) => {
          const payable =
            bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.OVERDUE;
          return (
            <div key={bill.id} className="card stack-sm">
              <div className="row-between">
                <div className="stack-xs">
                  <strong>{bill.serviceName} · {bill.periodLabel}</strong>
                  <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                    Jatuh tempo: {formatDateWIB(bill.dueDate)}
                  </span>
                </div>
                <StatusBadge status={bill.status} />
              </div>

              <div className="row-between">
                <strong className="tabular text-primary" style={{ fontSize: '1rem' }}>
                  {formatIDR(bill.amount)}
                </strong>
                {payable && (
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => setPayingBillId(payingBillId === bill.id ? null : bill.id)}
                  >
                    {payingBillId === bill.id ? 'Tutup' : 'Bayar Tagihan'}
                  </button>
                )}
              </div>

              {payingBillId === bill.id && (
                <form className="card-subtle stack-sm" onSubmit={handlePaySubmit}>
                  <label className="field">
                    <span className="field-label">Metode Simulasi</span>
                    <select className="select" value={method} onChange={(e) => setMethod(e.target.value)}>
                      <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
                      <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
                    </select>
                  </label>
                  <FileUpload label="Unggah Bukti Bayar Tagihan" file={proofFile} onChange={setProofFile} allowPdf />
                  <button type="submit" className="btn btn-primary btn-block" disabled={!proofFile}>
                    Kirim Pembayaran Tagihan
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
