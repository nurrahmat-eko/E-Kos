import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { getAdminReports } from '@/features/dashboard/dashboard.api';
import { downloadReportExport } from '@/services/fileService';
import { STATUS_META } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const STATUS_OPTIONS_BY_REPORT = {
  transactions: ['PENDING_VERIFICATION', 'APPROVED', 'REJECTED', 'CANCELLED'],
  payments: ['APPROVED', 'REJECTED'],
  refunds: ['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED'],
  bills: ['UNPAID', 'OVERDUE', 'PENDING_VERIFICATION', 'PAID', 'CANCELLED'],
  leases: ['ACTIVE', 'ENDED', 'CANCELLED'],
  complaints: ['SUBMITTED', 'IN_PROGRESS', 'RESOLVED'],
};

export function AdminReportsPage() {
  const [reportType, setReportType] = useState('leases');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [status, setStatus] = useState('ALL');
  const [txType, setTxType] = useState('ALL');
  const [exportError, setExportError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const supportsType = ['transactions', 'payments', 'refunds'].includes(reportType);

  const queryParams = {
    reportType,
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
    ...(status !== 'ALL' ? { status } : {}),
    ...(supportsType && txType !== 'ALL' ? { type: txType } : {}),
  };

  const reportQuery = useQuery({
    queryKey: ['admin', 'reports', queryParams],
    queryFn: () => getAdminReports(queryParams),
  });

  const handleReportTypeChange = (nextType) => {
    setReportType(nextType);
    setStatus('ALL');
    setTxType('ALL');
  };

  const handleExport = async (format) => {
    setExportError(null);
    setExporting(true);
    try {
      await downloadReportExport({ ...queryParams, format });
    } catch (err) {
      setExportError(extractApiError(err).message);
    } finally {
      setExporting(false);
    }
  };

  const rows = reportQuery.data ?? [];
  const statusOptions = STATUS_OPTIONS_BY_REPORT[reportType] || [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Laporan & Ekspor
          </h1>
          <p className="text-muted">
            Saring data dan ekspor ke format CSV atau PDF (membedakan sewa dari aplikasi dan sewa manual).
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Button
            variant="secondary"
            size="sm"
            disabled={exporting}
            onClick={() => handleExport('csv')}
          >
            <Download size={14} /> CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={exporting}
            onClick={() => handleExport('pdf')}
          >
            <Download size={14} /> PDF
          </Button>
        </div>
      </div>

      {exportError && (
        <div className="alert alert-danger" role="alert">
          {exportError}
        </div>
      )}

      <Card compact>
        <div className="grid-4">
          <label className="field">
            <span className="field-label">Jenis Laporan</span>
            <select
              className="select"
              value={reportType}
              onChange={(e) => handleReportTypeChange(e.target.value)}
            >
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
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s]?.label || s}
                </option>
              ))}
            </select>
          </label>
          {supportsType && (
            <label className="field">
              <span className="field-label">Jenis Transaksi</span>
              <select className="select" value={txType} onChange={(e) => setTxType(e.target.value)}>
                <option value="ALL">Semua Jenis</option>
                <option value="INITIAL_RENT">Sewa Awal</option>
                <option value="RENEWAL">Perpanjangan</option>
                <option value="SERVICE_BILL">Tagihan Layanan</option>
              </select>
            </label>
          )}
        </div>
      </Card>

      {reportQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : reportQuery.isError ? (
        <ErrorState
          message={extractApiError(reportQuery.error).message}
          onRetry={() => reportQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Tidak ada data laporan"
          description="Tidak ada data laporan untuk rentang filter ini."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>Rincian</th>
                <th>Nominal / Info</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id || row.transactionCode || idx}>
                  <td>
                    <strong>{row.userName || '-'}</strong>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{row.userEmail || ''}</div>
                  </td>
                  <td>
                    {reportType === 'leases'
                      ? `Kamar ${row.roomNumber} (${row.startDate} – ${row.endDate})`
                      : reportType === 'complaints'
                        ? `${row.title} (Kamar ${row.roomNumber || '-'})`
                        : reportType === 'bills'
                          ? `${row.serviceName} · ${row.periodLabel}`
                          : `${row.transactionCode || '-'} ${row.roomNumber ? `· Kamar ${row.roomNumber}` : ''}`}
                  </td>
                  <td>
                    {reportType === 'leases' ? (
                      row.isManual ? (
                        <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
                      ) : (
                        'Aplikasi'
                      )
                    ) : typeof row.amount === 'number' ? (
                      <strong className="tabular">{formatIDR(row.amount)}</strong>
                    ) : (
                      row.createdAt || '-'
                    )}
                  </td>
                  <td><StatusBadge status={row.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
