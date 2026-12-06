import { useState } from 'react';
import { DEMO_AUDIT_LOGS } from '@/services/demoData';
import { formatDateTimeWIB } from '@/utils/date.util';

export function AdminAuditLogsPage() {
  const [entityFilter, setEntityFilter] = useState('ALL');

  const filtered = DEMO_AUDIT_LOGS.filter(
    (log) => entityFilter === 'ALL' || log.entityType === entityFilter
  );

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Catatan Aktivitas (Audit Log)</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Bersifat append-only (tidak pernah diubah/dihapus) dengan stempel waktu WIB dan pelaku aksi (BR-21).
          </p>
        </div>

        <select
          className="select"
          style={{ width: 200 }}
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
        >
          <option value="ALL">Semua Entitas</option>
          <option value="Lease">Lease</option>
          <option value="PaymentTransaction">PaymentTransaction</option>
          <option value="IdentityDocument">IdentityDocument</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Waktu (WIB)</th>
              <th>Pelaku</th>
              <th>Aksi</th>
              <th>Entitas</th>
              <th>Ringkasan</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((log) => (
              <tr key={log.id}>
                <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                  {formatDateTimeWIB(log.createdAt)}
                </td>
                <td>
                  <span className={`badge ${log.actorName === 'SYSTEM' ? 'badge-info' : 'badge-neutral'}`}>
                    {log.actorName}
                  </span>
                </td>
                <td className="font-mono" style={{ fontSize: '0.78rem' }}>{log.action}</td>
                <td>{log.entityType}</td>
                <td>{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
