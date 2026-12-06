import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listAdminComplaints, updateAdminComplaint } from '@/features/complaints/complaints.api';
import { COMPLAINT_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

const NEXT_STATUS = {
  [COMPLAINT_STATUS.SUBMITTED]: {
    status: COMPLAINT_STATUS.IN_PROGRESS,
    label: 'Mulai Proses (Diproses)',
  },
  [COMPLAINT_STATUS.IN_PROGRESS]: {
    status: COMPLAINT_STATUS.RESOLVED,
    label: 'Tandai Selesai (Final)',
  },
};

export function AdminComplaintsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [noteInputs, setNoteInputs] = useState({});
  const [internalFlags, setInternalFlags] = useState({});
  const [feedback, setFeedback] = useState(null);

  const complaintsQuery = useQuery({
    queryKey: ['admin', 'complaints', statusFilter],
    queryFn: () =>
      listAdminComplaints({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        page: 1,
        limit: 50,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminComplaint(id, payload),
    onSuccess: async (_, vars) => {
      setNoteInputs((prev) => ({ ...prev, [vars.id]: '' }));
      setFeedback({ type: 'success', text: 'Pengaduan berhasil diperbarui.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'complaints'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const complaints = complaintsQuery.data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Tindak Lanjut Pengaduan</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Transisi satu langkah maju (Diajukan → Diproses → Selesai, tanpa reopen). Catatan internal hanya terlihat oleh Admin (BR-17).
          </p>
        </div>

        <select
          className="select"
          style={{ width: 185 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status</option>
          <option value={COMPLAINT_STATUS.SUBMITTED}>Diajukan</option>
          <option value={COMPLAINT_STATUS.IN_PROGRESS}>Diproses</option>
          <option value={COMPLAINT_STATUS.RESOLVED}>Selesai</option>
        </select>
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {complaintsQuery.isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat pengaduan...</div>
      ) : complaints.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Tidak ada pengaduan pada filter ini.</p>
        </div>
      ) : (
        <div className="stack-md">
          {complaints.map((c) => {
            const nextStep = NEXT_STATUS[c.status];
            const noteVal = noteInputs[c.id] || '';
            const isInt = Boolean(internalFlags[c.id]);

            return (
              <div key={c.id} className="card stack-sm">
                <div className="row-between">
                  <div>
                    <strong>{c.title}</strong>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {c.user?.name} · Kamar {c.roomNumber || '-'} · {formatDateTimeWIB(c.createdAt)}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <p className="text-muted" style={{ fontSize: '0.86rem' }}>{c.description}</p>

                {c.attachmentUrl && (
                  <PrivateFileViewer fileUrl={c.attachmentUrl} fallbackLabel="Lampiran Pengaduan" />
                )}

                {(c.notes || []).length > 0 && (
                  <div className="stack-xs">
                    {c.notes.map((n) => (
                      <div key={n.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                        <div className="row-between">
                          <strong>{formatDateTimeWIB(n.createdAt)}</strong>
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
                )}

                {c.status !== COMPLAINT_STATUS.RESOLVED && (
                  <div className="card-subtle stack-sm">
                    <textarea
                      className="textarea"
                      rows={2}
                      placeholder="Tambah catatan tindak lanjut..."
                      value={noteVal}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                    />
                    <label className="row" style={{ fontSize: '0.82rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={isInt}
                        onChange={(e) =>
                          setInternalFlags((prev) => ({ ...prev, [c.id]: e.target.checked }))
                        }
                        style={{ accentColor: 'var(--color-primary)' }}
                      />
                      <span>Tandai sebagai Catatan Internal (tidak terlihat penyewa)</span>
                    </label>
                    <div className="grid-2">
                      <button
                        type="button"
                        disabled={!noteVal.trim() || updateMutation.isPending}
                        className="btn btn-sm btn-outline btn-block"
                        onClick={() =>
                          updateMutation.mutate({
                            id: c.id,
                            payload: { note: noteVal.trim(), isInternal: isInt },
                          })
                        }
                      >
                        Tambah Catatan
                      </button>
                      {nextStep && (
                        <button
                          type="button"
                          disabled={updateMutation.isPending}
                          className="btn btn-sm btn-secondary btn-block"
                          onClick={() =>
                            updateMutation.mutate({
                              id: c.id,
                              payload: {
                                status: nextStep.status,
                                ...(noteVal.trim()
                                  ? { note: noteVal.trim(), isInternal: isInt }
                                  : {}),
                              },
                            })
                          }
                        >
                          {nextStep.label}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
