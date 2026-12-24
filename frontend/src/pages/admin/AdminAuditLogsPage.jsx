import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listAdminAuditLogs } from '@/features/audit/audit.api';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminAuditLogsPage() {
  const [entityType, setEntityType] = useState('ALL');
  const [action, setAction] = useState('');
  const debouncedAction = useDebounce(action, 300);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const queryParams = {
    page,
    limit: 20,
    ...(entityType !== 'ALL' ? { entityType } : {}),
    ...(debouncedAction.trim() ? { action: debouncedAction.trim() } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  };

  const handleResetFilters = () => {
    setEntityType('ALL');
    setAction('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'audit-logs', queryParams],
    queryFn: () => listAdminAuditLogs(queryParams),
  });

  const logs = data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
          Catatan Aktivitas (Audit Log)
        </h1>
        <p className="text-muted">
          Catatan tersimpan permanen tanpa dapat diubah atau dihapus, lengkap dengan waktu WIB dan pelaku aksi.
        </p>
      </div>

      <Card compact>
        <div className="grid-4" style={{ alignItems: 'end' }}>
          <label className="field">
            <span className="field-label">Entitas</span>
            <select
              className="select"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Semua Entitas</option>
              <option value="User">User</option>
              <option value="Room">Room</option>
              <option value="RentalPrice">RentalPrice</option>
              <option value="Discount">Discount</option>
              <option value="HouseRule">HouseRule</option>
              <option value="IdentityDocument">IdentityDocument</option>
              <option value="PaymentTransaction">PaymentTransaction</option>
              <option value="Lease">Lease</option>
              <option value="RefundRequest">RefundRequest</option>
              <option value="ServiceBill">ServiceBill</option>
              <option value="Complaint">Complaint</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Aksi</span>
            <input
              type="search"
              className="input"
              placeholder="Contoh: PAYMENT_APPROVED"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Dari Tanggal</span>
            <input
              type="date"
              className="input"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Sampai Tanggal</span>
            <input
              type="date"
              className="input"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <div>
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Reset Filter
            </Button>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Belum ada catatan audit"
          description="Tidak ada aktivitas tercatat pada filter ini."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu (WIB)</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Entitas</th>
                <th>Metadata</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                    {formatDateTimeWIB(log.createdAt)}
                  </td>
                  <td>
                    <span className={`badge ${log.actor ? 'badge-neutral' : 'badge-info'}`}>
                      {log.actor?.name || 'SYSTEM'}
                    </span>
                  </td>
                  <td className="font-mono" style={{ fontSize: '0.78rem' }}>{log.action}</td>
                  <td>{log.entityType}</td>
                  <td
                    className="font-mono text-muted"
                    style={{ fontSize: '0.75rem', maxWidth: 320, overflowWrap: 'anywhere' }}
                  >
                    {log.metadata ? JSON.stringify(log.metadata) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
