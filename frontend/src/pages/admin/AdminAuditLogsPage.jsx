import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listAdminAuditLogs } from '@/features/audit/audit.api';
import { formatDateTimeWIB } from '@/utils/date.util';
import { formatAuditAction, formatAuditEntity, formatAuditMetadata } from '@/utils/audit.util';
import { extractApiError } from '@/utils/error.util';
import { Pagination } from '@/components/ui/Pagination';

export function AdminAuditLogsPage() {
  const [entityType, setEntityType] = useState('ALL');
  const [action, setAction] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const queryParams = {
    page,
    limit: 20,
    ...(entityType !== 'ALL' ? { entityType } : {}),
    ...(action.trim() ? { action: action.trim() } : {}),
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
        <h1 style={{ fontSize: '1.55rem' }}>Catatan Aktivitas (Audit Log)</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Bersifat append-only (tidak pernah diubah/dihapus) dengan stempel waktu WIB dan pelaku aksi.
        </p>
      </div>

      <div className="card grid-4" style={{ alignItems: 'end' }}>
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
          <button type="button" className="btn btn-sm btn-outline" onClick={handleResetFilters}>
            Reset Filter
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat catatan audit...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : logs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Belum ada catatan audit pada filter ini.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu (WIB)</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Entitas</th>
                <th>Keterangan</th>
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
                  <td style={{ fontWeight: 600 }}>{formatAuditAction(log.action)}</td>
                  <td>{formatAuditEntity(log.entityType)}</td>
                  <td className="text-muted" style={{ fontSize: '0.82rem', maxWidth: 380, lineHeight: 1.55 }}>
                    {formatAuditMetadata(log.metadata)}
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
