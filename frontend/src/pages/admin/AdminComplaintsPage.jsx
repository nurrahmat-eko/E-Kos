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
    label: 'Mulai proses',
  },
  [COMPLAINT_STATUS.IN_PROGRESS]: {
    status: COMPLAINT_STATUS.RESOLVED,
    label: 'Tandai selesai',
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
    <div className="rk-stack">
      <select
        className="rk-select"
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

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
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
        <div className="rk-stack">
          {complaints.map((c) => {
            const nextStep = NEXT_STATUS[c.status];
            const noteVal = noteInputs[c.id] || '';
            const isInt = Boolean(internalFlags[c.id]);

            return (
              <Card key={c.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>{c.title}</strong>
                  <StatusBadge status={c.status} />
                </div>

                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {c.user?.name} · Kamar {c.roomNumber || '-'} · {formatDateTimeWIB(c.createdAt)}
                </span>
                <p className="text-muted">{c.description}</p>

                {c.attachmentUrl && (
                  <PrivateFileViewer fileUrl={c.attachmentUrl} fallbackLabel="Lampiran Pengaduan" />
                )}

                {(c.notes || []).length > 0 && (
                  <div className="rk-stack-xs">
                    {c.notes.map((n) => (
                      <div key={n.id} className="rk-subcard" style={{ fontSize: '0.8125rem' }}>
                        <div className="rk-row">
                          <strong>{formatDateTimeWIB(n.createdAt)}</strong>
                          <span className={`rk-pill ${n.isInternal ? '' : 'rk-pill--success'}`}>
                            {n.isInternal ? 'Internal' : 'Terlihat penyewa'}
                          </span>
                        </div>
                        <span>{n.note}</span>
                      </div>
                    ))}
                  </div>
                )}

                {c.status !== COMPLAINT_STATUS.RESOLVED && (
                  <div className="rk-subcard rk-stack-sm">
                    <textarea
                      className="rk-textarea"
                      rows={2}
                      placeholder="Tambah catatan tindak lanjut..."
                      aria-label={`Catatan untuk ${c.title}`}
                      value={noteVal}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                    />
                    <label className="rk-checkbox-row">
                      <input
                        type="checkbox"
                        checked={isInt}
                        onChange={(e) =>
                          setInternalFlags((prev) => ({ ...prev, [c.id]: e.target.checked }))
                        }
                      />
                      <span>Catatan internal (tidak terlihat penyewa)</span>
                    </label>
                    <div className="rk-grid-2">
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
                        Tambah catatan
                      </Button>
                      {nextStep && (
                        <Button
                          variant="primary"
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
