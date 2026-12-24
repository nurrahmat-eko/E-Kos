import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listAdminComplaints, updateAdminComplaint } from '@/features/complaints/complaints.api';
import { COMPLAINT_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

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
  const [page, setPage] = useState(1);
  const [noteInputs, setNoteInputs] = useState({});
  const [internalFlags, setInternalFlags] = useState({});
  const [feedback, setFeedback] = useState(null);

  const complaintsQuery = useQuery({
    queryKey: ['admin', 'complaints', statusFilter, page],
    queryFn: () =>
      listAdminComplaints({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        page,
        limit: 20,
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
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Tindak Lanjut Pengaduan
          </h1>
          <p className="text-muted">
            Status bergerak satu arah maju (Diajukan → Diproses → Selesai). Catatan internal hanya terlihat oleh pengelola.
          </p>
        </div>

        <select
          className="select"
          style={{ width: '100%', maxWidth: 200 }}
          aria-label="Filter status pengaduan"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">Semua Status</option>
          <option value={COMPLAINT_STATUS.SUBMITTED}>Diajukan</option>
          <option value={COMPLAINT_STATUS.IN_PROGRESS}>Diproses</option>
          <option value={COMPLAINT_STATUS.RESOLVED}>Selesai</option>
        </select>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {complaintsQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : complaintsQuery.isError ? (
        <ErrorState
          message={extractApiError(complaintsQuery.error).message}
          onRetry={() => complaintsQuery.refetch()}
        />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="Tidak ada pengaduan"
          description="Tidak ada pengaduan penghuni pada filter status ini."
        />
      ) : (
        <div className="stack-md">
          {complaints.map((c) => {
            const nextStep = NEXT_STATUS[c.status];
            const noteVal = noteInputs[c.id] || '';
            const isInt = Boolean(internalFlags[c.id]);

            return (
              <Card compact key={c.id} style={{ gap: 10 }}>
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
                            <span className="badge badge-neutral">Internal (Pengelola Saja)</span>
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
                      aria-label={`Catatan untuk ${c.title}`}
                      value={noteVal}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                    />
                    <label
                      className="row"
                      style={{ fontSize: '0.84rem', cursor: 'pointer', minHeight: 44, flexWrap: 'nowrap' }}
                    >
                      <input
                        type="checkbox"
                        checked={isInt}
                        onChange={(e) =>
                          setInternalFlags((prev) => ({ ...prev, [c.id]: e.target.checked }))
                        }
                        style={{ width: 18, height: 18, flexShrink: 0, accentColor: 'var(--color-primary)' }}
                      />
                      <span>Tandai sebagai Catatan Internal (tidak terlihat penyewa)</span>
                    </label>
                    <div className="grid-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        block
                        disabled={!noteVal.trim() || updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: c.id,
                            payload: { note: noteVal.trim(), isInternal: isInt },
                          })
                        }
                      >
                        Tambah Catatan
                      </Button>
                      {nextStep && (
                        <Button
                          variant="selected"
                          size="sm"
                          block
                          disabled={updateMutation.isPending}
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
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={complaintsQuery.data?.meta} onPageChange={setPage} />
    </div>
  );
}
