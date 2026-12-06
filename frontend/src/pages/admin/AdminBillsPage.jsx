import { useState } from 'react';
import { DEMO_BILLS } from '@/services/demoData';
import { BILL_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { formatDateWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminBillsPage() {
  const [bills, setBills] = useState(DEMO_BILLS);

  const cancelBill = (id) => {
    setBills((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: BILL_STATUS.CANCELLED } : b))
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Layanan Tambahan & Tagihan</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Pembatalan tagihan hanya diizinkan dari status Belum Dibayar atau Terlambat dengan alasan wajib (SRS-8.2).
        </p>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Penyewa & Kamar</th>
              <th>Layanan & Periode</th>
              <th>Nominal</th>
              <th>Jatuh Tempo</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((b) => {
              const canCancel =
                b.status === BILL_STATUS.UNPAID || b.status === BILL_STATUS.OVERDUE;
              return (
                <tr key={b.id}>
                  <td>
                    <strong>{b.tenantName}</strong>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>Kamar {b.roomNumber}</div>
                  </td>
                  <td>{b.serviceName} · {b.periodLabel}</td>
                  <td className="tabular">{formatIDR(b.amount)}</td>
                  <td>{formatDateWIB(b.dueDate)}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td>
                    {canCancel ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => cancelBill(b.id)}
                      >
                        Batalkan
                      </button>
                    ) : (
                      <span className="text-muted" style={{ fontSize: '0.76rem' }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
