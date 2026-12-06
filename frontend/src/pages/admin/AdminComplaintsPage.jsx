import { useState } from 'react';
import { DEMO_COMPLAINTS } from '@/services/demoData';
import { COMPLAINT_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState(DEMO_COMPLAINTS);
  const [noteText, setNoteText] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const addNote = (id) => {
    if (!noteText.trim()) return;
    setComplaints((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              notes: [
                ...c.notes,
                {
                  id: `cn-${Date.now()}`,
                  author: 'Admin Kos',
                  note: noteText.trim(),
                  isInternal,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : c
      )
    );
    setNoteText('');
  };

  const advanceStatus = (id, next) => {
    setComplaints((prev) => prev.map((c) => (c.id === id ? { ...c, status: next } : c)));
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Tindak Lanjut Pengaduan</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Transisi satu arah (Diajukan → Diproses → Selesai, tanpa reopen). Catatan internal hanya terlihat oleh Admin (BR-17).
        </p>
      </div>

      <div className="stack-md">
        {complaints.map((c) => (
          <div key={c.id} className="card stack-sm">
            <div className="row-between">
              <div>
                <strong>{c.title}</strong>
                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                  {c.tenantName} · Kamar {c.roomNumber} · {formatDateTimeWIB(c.createdAt)}
                </div>
              </div>
              <StatusBadge status={c.status} />
            </div>

            <p className="text-muted" style={{ fontSize: '0.86rem' }}>{c.description}</p>

            <div className="stack-xs">
              {c.notes.map((n) => (
                <div key={n.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                  <div className="row-between">
                    <strong>{n.author} · {formatDateTimeWIB(n.createdAt)}</strong>
                    {n.isInternal ? (
                      <span className="badge badge-neutral">Internal (Admin Saja)</span>
                    ) : (
                      <span className="badge badge-success">Terlihat Penyewa</span>
                    )}
                  </div>
                  <span>{n.note}</span>
                </div>
              ))}
            </div>

            {c.status !== COMPLAINT_STATUS.RESOLVED && (
              <div className="card-subtle stack-sm">
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Tambah catatan tindak lanjut..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <label className="row" style={{ fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    style={{ accentColor: 'var(--color-primary)' }}
                  />
                  <span>Tandai sebagai Catatan Internal (tidak terlihat penyewa)</span>
                </label>
                <div className="grid-2">
                  <button type="button" className="btn btn-sm btn-outline btn-block" onClick={() => addNote(c.id)}>
                    Tambah Catatan
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary btn-block"
                    onClick={() => advanceStatus(c.id, COMPLAINT_STATUS.RESOLVED)}
                  >
                    Tandai Selesai (Final)
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
