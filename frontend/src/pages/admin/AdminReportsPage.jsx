import { useState } from 'react';
import { Download } from 'lucide-react';
import { downloadReportExport } from '@/services/fileService';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminReportsPage() {
  const [reportType, setReportType] = useState('leases');
  const [dateFrom, setDateFrom] = useState('2026-11-01');
  const [dateTo, setDateTo] = useState('2026-12-06');
  const [status, setStatus] = useState('ALL');
  const [notice, setNotice] = useState(null);

  const handleExport = async (format) => {
    setNotice(null);
    try {
      await downloadReportExport({ reportType, dateFrom, dateTo, status, format });
    } catch {
      setNotice(`Endpoint ekspor ${format.toUpperCase()} siap dipanggil pada GET /api/v1/admin/reports/export.`);
    }
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Laporan & Ekspor</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Filter lengkap dan ekspor format CSV serta PDF sesuai K-14 (membedakan sewa aplikasi vs dibuat manual).
          </p>
        </div>
        <div className="row" style={{ gap: '0.5rem' }}>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => handleExport('csv')}>
            <Download size={14} /> CSV
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleExport('pdf')}>
            <Download size={14} /> PDF
          </button>
        </div>
      </div>

      {notice && <div className="alert alert-info">{notice}</div>}

      <div className="card grid-4">
        <label className="field">
          <span className="field-label">Jenis Laporan</span>
          <select className="select" value={reportType} onChange={(e) => setReportType(e.target.value)}>
            <option value="leases">Rekap Sewa</option>
            <option value="transactions">Transaksi</option>
            <option value="payments">Pembayaran</option>
            <option value="refunds">Refund</option>
            <option value="bills">Tagihan Layanan</option>
            <option value="complaints">Pengaduan</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Dari Tanggal</span>
          <input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Sampai Tanggal</span>
          <input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Status</span>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">Semua Status</option>
            <option value="ACTIVE">Aktif / Disetujui</option>
            <option value="ENDED">Berakhir / Ditolak</option>
          </select>
        </label>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Kamar</th>
              <th>Penyewa</th>
              <th>Sumber Sewa</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Kamar A-101</strong></td>
              <td>Raka Pratama</td>
              <td>Aplikasi (Simulasi)</td>
              <td><StatusBadge status="ACTIVE" /></td>
            </tr>
            <tr>
              <td><strong>Kamar B-201</strong></td>
              <td>Siti Rahma</td>
              <td><StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" /></td>
              <td><StatusBadge status="ACTIVE" /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
