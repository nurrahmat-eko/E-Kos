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
  const totalAmount = rows.reduce(
    (sum, row) => sum + (typeof row.amount === 'number' ? row.amount : 0),
    0
  );

  const renderDetail = (row) => {
    if (reportType === 'leases') {
      return `Kamar ${row.roomNumber} (${row.startDate} – ${row.endDate})`;
    }
    if (reportType === 'complaints') {
      return `${row.title} (Kamar ${row.roomNumber || '-'})`;
    }
    if (reportType === 'bills') {
      return `${row.serviceName} · ${row.periodLabel}`;
    }
    return `${row.transactionCode || '-'}${row.roomNumber ? ` · Kamar ${row.roomNumber}` : ''}`;
  };

  return (
    <div className="rk-stack">
      <Card className="rk-card--panel" style={{ gap: 12 }}>
        <h2 className="rk-h2">Laporan & ekspor</h2>
        <div className="rk-grid-auto">
          <label className="rk-field">
            <span className="rk-field-label">Jenis Laporan</span>
            <select
              className="rk-select"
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
          <label className="rk-field">
            <span className="rk-field-label">Status</span>
            <select className="rk-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">Semua Status</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s]?.label || s}
                </option>
              ))}
            </select>
          </label>
          <label className="rk-field">
            <span className="rk-field-label">Dari</span>
            <input
              type="date"
              className="rk-control"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </label>
          <label className="rk-field">
            <span className="rk-field-label">Sampai</span>
            <input
              type="date"
              className="rk-control"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </label>
          {supportsType && (
            <label className="rk-field">
              <span className="rk-field-label">Jenis Transaksi</span>
              <select
                className="rk-select"
                value={txType}
                onChange={(e) => setTxType(e.target.value)}
              >
                <option value="ALL">Semua Jenis</option>
                <option value="INITIAL_RENT">Sewa Awal</option>
                <option value="RENEWAL">Perpanjangan</option>
                <option value="SERVICE_BILL">Tagihan Layanan</option>
              </select>
            </label>
          )}
        </div>

        <div className="rk-grid-2">
          <Button
            type="button"
            variant="primary"
            block
            disabled={exporting}
            onClick={() => handleExport('csv')}
          >
            <Download size={15} aria-hidden="true" /> Ekspor CSV
          </Button>
          <Button
            type="button"
            variant="secondary"
            block
            disabled={exporting}
            onClick={() => handleExport('pdf')}
          >
            <Download size={15} aria-hidden="true" /> Ekspor PDF
          </Button>
        </div>
      </Card>

      {exportError && (
        <div className="rk-notice rk-notice--danger" role="alert">
          {exportError}
        </div>
      )}

      {!reportQuery.isLoading && !reportQuery.isError && rows.length > 0 && (
        <div className="rk-grid-2">
          <Card className="rk-card--panel">
            <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
              Jumlah data
            </span>
            <h2 className="rk-h2 tabular">{rows.length}</h2>
          </Card>
          <Card variant="accent" className="rk-card--panel">
            <span style={{ fontSize: '0.8125rem' }}>Total nominal</span>
            <h2 className="rk-h2 tabular">{totalAmount > 0 ? formatIDR(totalAmount) : '—'}</h2>
          </Card>
        </div>
      )}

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
        <>
          {/* Ponsel & Tablet: Daftar Kartu */}
          <div className="rk-list-mobile">
            {rows.map((row, idx) => (
              <Card key={row.id || row.transactionCode || idx} className="rk-card--panel">
                <div className="rk-row">
                  <strong>{row.userName || '-'}</strong>
                  <StatusBadge status={row.status} />
                </div>
                <p className="text-muted">{renderDetail(row)}</p>
                <div className="rk-row">
                  <span className="text-muted" style={{ fontSize: '0.75rem', overflowWrap: 'anywhere' }}>
                    {row.userEmail || ''}
                  </span>
                  {reportType === 'leases' ? (
                    row.isManual ? (
                      <StatusBadge status="MANUAL" labelOverride="Manual" variantOverride="info" />
                    ) : (
                      <span className="rk-pill">Aplikasi</span>
                    )
                  ) : typeof row.amount === 'number' ? (
                    <strong className="tabular">{formatIDR(row.amount)}</strong>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop >=1024px: Tabel Bersih */}
          <div className="rk-table-desktop rk-table-wrap">
            <table className="rk-table">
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
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        {row.userEmail || ''}
                      </div>
                    </td>
                    <td>{renderDetail(row)}</td>
                    <td>
                      {reportType === 'leases' ? (
                        row.isManual ? (
                          <StatusBadge status="MANUAL" labelOverride="Manual" variantOverride="info" />
                        ) : (
                          'Aplikasi'
                        )
                      ) : typeof row.amount === 'number' ? (
                        <strong className="tabular">{formatIDR(row.amount)}</strong>
                      ) : (
                        row.createdAt || '-'
                      )}
                    </td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
