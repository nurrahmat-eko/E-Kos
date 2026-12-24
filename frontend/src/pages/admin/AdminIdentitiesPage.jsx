import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decideIdentity, listAdminIdentities } from '@/features/identities/identities.api';
import { IDENTITY_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { AdminQueueTabs } from '@/components/layout/AdminQueueTabs';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function AdminIdentitiesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState(IDENTITY_STATUS.PENDING_VERIFICATION);
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState(null);
  const [reason, setReason] = useState('');
  const [fixInstruction, setFixInstruction] = useState('');
  const [confirmRejectId, setConfirmRejectId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'identities', statusFilter, page],
    queryFn: () => listAdminIdentities({ status: statusFilter, page, limit: 20 }),
    staleTime: 0,
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, payload }) => decideIdentity(id, payload),
    onSuccess: async () => {
      setActiveId(null);
      setConfirmRejectId(null);
      setReason('');
      setFixInstruction('');
      setFeedback({ type: 'success', text: 'Keputusan verifikasi identitas berhasil disimpan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'identities'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]);
    },
    onError: (err) => {
      setConfirmRejectId(null);
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    },
  });

  const items = data?.items ?? [];

  const toggleReview = (id) => {
    setReason('');
    setFixInstruction('');
    setFeedback(null);
    setActiveId((prev) => (prev === id ? null : id));
  };

  const handleDecision = (id, status) => {
    setFeedback(null);
    if (status === IDENTITY_STATUS.NEEDS_REVISION && (!reason.trim() || !fixInstruction.trim())) {
      setFeedback({
        type: 'danger',
        text: 'Alasan dan instruksi perbaikan wajib diisi untuk status Perlu Perbaikan.',
      });
      return;
    }
    if (status === IDENTITY_STATUS.REJECTED_FINAL && !reason.trim()) {
      setFeedback({ type: 'danger', text: 'Alasan wajib diisi untuk status Ditolak Final.' });
      return;
    }
    decideMutation.mutate({
      id,
      payload: {
        status,
        reason: reason.trim() || undefined,
        fixInstruction: status === IDENTITY_STATUS.NEEDS_REVISION ? fixInstruction.trim() : undefined,
      },
    });
  };

  return (
    <div className="rk-stack">
      <AdminQueueTabs active="identities" />

      <select
        className="rk-select"
        aria-label="Filter status identitas"
        value={statusFilter}
        onChange={(e) => {
          setStatusFilter(e.target.value);
          setPage(1);
          setActiveId(null);
        }}
      >
        <option value={IDENTITY_STATUS.PENDING_VERIFICATION}>Menunggu Verifikasi</option>
        <option value={IDENTITY_STATUS.NEEDS_REVISION}>Perlu Perbaikan</option>
        <option value={IDENTITY_STATUS.APPROVED}>Disetujui</option>
        <option value={IDENTITY_STATUS.REJECTED_FINAL}>Ditolak Final</option>
      </select>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Antrean kosong"
          description="Tidak ada dokumen identitas pada status ini."
        />
      ) : (
        <div className="rk-stack">
          {items.map((item) => {
            const isOpen = activeId === item.id;
            const canDecide =
              item.status === IDENTITY_STATUS.PENDING_VERIFICATION ||
              item.status === IDENTITY_STATUS.APPROVED;
            const waitingMs = Date.now() - new Date(item.createdAt).getTime();
            const waitingHours = Math.max(0, Math.floor(waitingMs / (1000 * 60 * 60)));
            const isOverdue =
              item.status === IDENTITY_STATUS.PENDING_VERIFICATION && waitingMs > ONE_DAY_MS;

            return (
              <Card key={item.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>{item.user?.fullName || item.user?.name}</strong>
                  <div className="rk-inline" style={{ gap: 6 }}>
                    <OverdueReviewBadge show={isOverdue} />
                    <StatusBadge status={item.status} />
                  </div>
                </div>

                <p className="text-muted">
                  No. identitas <span className="font-mono">{item.idNumber}</span> · v{item.version}
                  {item.status === IDENTITY_STATUS.PENDING_VERIFICATION &&
                    ` · menunggu ${waitingHours} jam`}
                </p>
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {item.user?.email} · {item.user?.phoneNumber || '-'} ·{' '}
                  {formatDateTimeWIB(item.createdAt)}
                </span>

                {item.isIdNumberInActiveLease && (
                  <div className="rk-notice rk-notice--accent">
                    <strong>Penanda risiko: periksa data ganda (dipakai di sewa aktif lain).</strong>
                  </div>
                )}

                {item.isIdNumberFromRiskyAccount && (
                  <div className="rk-notice rk-notice--accent">
                    <strong>Peringatan: pernah tercatat di akun ditolak final/nonaktif.</strong>
                  </div>
                )}

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  block
                  aria-expanded={isOpen}
                  onClick={() => toggleReview(item.id)}
                >
                  {isOpen ? 'Tutup dokumen' : 'Lihat dokumen'}
                </Button>

                {isOpen && (
                  <div className="rk-grid-split" style={{ paddingTop: 6 }}>
                    <PrivateFileViewer fileUrl={item.fileUrl} fallbackLabel="Dokumen KTP" />

                    {canDecide && (
                      <div className="rk-subcard rk-stack-sm">
                        <label className="rk-field">
                          <span className="rk-field-label">Alasan / catatan</span>
                          <textarea
                            className="rk-textarea"
                            rows={2}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Wajib untuk perlu perbaikan / tolak final"
                          />
                        </label>
                        <label className="rk-field">
                          <span className="rk-field-label">Instruksi perbaikan</span>
                          <input
                            className="rk-control"
                            value={fixInstruction}
                            onChange={(e) => setFixInstruction(e.target.value)}
                            placeholder="Mis. unggah ulang lebih terang"
                          />
                        </label>
                        {item.status === IDENTITY_STATUS.PENDING_VERIFICATION && (
                          <Button
                            variant="primary"
                            block
                            loading={decideMutation.isPending}
                            onClick={() => handleDecision(item.id, IDENTITY_STATUS.APPROVED)}
                          >
                            Setujui
                          </Button>
                        )}
                        <div className="rk-grid-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            block
                            disabled={decideMutation.isPending}
                            onClick={() => handleDecision(item.id, IDENTITY_STATUS.NEEDS_REVISION)}
                          >
                            {item.status === IDENTITY_STATUS.APPROVED
                              ? 'Minta pembaruan'
                              : 'Perlu perbaikan'}
                          </Button>
                          {item.status === IDENTITY_STATUS.PENDING_VERIFICATION && (
                            <Button
                              variant="danger"
                              size="sm"
                              block
                              disabled={decideMutation.isPending}
                              onClick={() => {
                                setFeedback(null);
                                if (!reason.trim()) {
                                  setFeedback({
                                    type: 'danger',
                                    text: 'Alasan wajib diisi untuk status Ditolak Final.',
                                  });
                                  return;
                                }
                                setConfirmRejectId(item.id);
                              }}
                            >
                              Tolak final
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmRejectId)}
        title="Tolak Final Identitas?"
        message="Penolakan final bersifat permanen dan pengguna tidak dapat mengunggah ulang dokumen identitas melalui aplikasi."
        confirmLabel="Ya, Tolak Final"
        variant="danger"
        isPending={decideMutation.isPending}
        onCancel={() => setConfirmRejectId(null)}
        onConfirm={() => {
          if (!confirmRejectId) return;
          handleDecision(confirmRejectId, IDENTITY_STATUS.REJECTED_FINAL);
        }}
      />
    </div>
  );
}
