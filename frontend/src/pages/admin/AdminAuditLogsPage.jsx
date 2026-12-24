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
    <div className="rk-stack">
      <Card className="rk-card--panel" style={{ gap: 10 }}>
        <div className="rk-grid-auto">
          <label className="rk-field">
            <span className="rk-field-label">Entitas</span>
            <select
              className="rk-select"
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
          <label className="rk-field">
            <span className="rk-field-label">Aksi</span>
            <input
              type="search"
              className="rk-control"
              placeholder="Contoh: PAYMENT_APPROVED"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="rk-field">
            <span className="rk-field-label">Dari</span>
            <input
              type="date"
              className="rk-control"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="rk-field">
            <span className="rk-field-label">Sampai</span>
            <input
              type="date"
              className="rk-control"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
        <Button variant="secondary" size="sm" block onClick={handleResetFilters}>
          Reset filter
        </Button>
      </Card>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Belum ada catatan audit"
          description="Tidak ada aktivitas tercatat pada filter ini."
        />
      ) : (
        <div className="rk-grid-auto">
          {logs.map((log) => (
            <Card key={log.id} className="rk-card--panel">
              <div className="rk-row">
                <strong className="font-mono" style={{ fontSize: '0.8125rem', overflowWrap: 'anywhere' }}>
                  {log.action}
                </strong>
                <span className={`rk-pill ${log.actor ? '' : 'rk-pill--info'}`}>
                  {log.actor?.name || 'SYSTEM'}
                </span>
              </div>
              <div className="rk-row" style={{ fontSize: '0.75rem' }}>
                <span className="text-muted">{log.entityType}</span>
                <span className="text-muted tabular">{formatDateTimeWIB(log.createdAt)}</span>
              </div>
              {log.metadata && (
                <div
                  className="rk-subcard font-mono text-muted"
                  style={{ fontSize: '0.72rem', overflowWrap: 'anywhere' }}
                >
                  {JSON.stringify(log.metadata)}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
