import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { decideIdentity, listAdminIdentities } from '@/features/identities/identities.api';
import { IDENTITY_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

export function AdminIdentitiesPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState(IDENTITY_STATUS.PENDING_VERIFICATION);
  const [activeId, setActiveId] = useState(null);
  const [reason, setReason] = useState('');
  const [fixInstruction, setFixInstruction] = useState('');
  const [confirmRejectId, setConfirmRejectId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'identities', statusFilter],
    queryFn: () => listAdminIdentities({ status: statusFilter, page: 1, limit: 50 }),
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
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Antrean Verifikasi Identitas</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Peringatan tampil otomatis bila NIK sedang aktif di sewa lain atau pernah tercatat pada akun bermasalah.
          </p>
        </div>

        <select
          className="select"
          style={{ width: 210 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value={IDENTITY_STATUS.PENDING_VERIFICATION}>Menunggu Verifikasi</option>
          <option value={IDENTITY_STATUS.NEEDS_REVISION}>Perlu Perbaikan</option>
          <option value={IDENTITY_STATUS.APPROVED}>Disetujui</option>
          <option value={IDENTITY_STATUS.REJECTED_FINAL}>Ditolak Final</option>
        </select>
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat antrean identitas...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Tidak ada dokumen identitas pada status ini.</p>
        </div>
      ) : (
        <div className="stack-md">
          {items.map((item) => {
            const isOpen = activeId === item.id;
            const canDecide =
              item.status === IDENTITY_STATUS.PENDING_VERIFICATION ||
              item.status === IDENTITY_STATUS.APPROVED;
            const waitingHours = Math.floor(
              (Date.now() - new Date(item.createdAt).getTime()) / (1000 * 60 * 60)
            );
            const isOverdue =
              item.status === IDENTITY_STATUS.PENDING_VERIFICATION && waitingHours >= 24;
            return (
              <div key={item.id} className="card stack-sm">
                <div className="row-between">
                  <div className="stack-xs">
                    <strong>
                      {item.user?.fullName || item.user?.name} · Unggahan v{item.version}
                    </strong>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      {item.user?.email} · {item.user?.phoneNumber || '-'} · NIK:{' '}
                      <span className="font-mono">{item.idNumber}</span> · {formatDateTimeWIB(item.createdAt)}
                      {item.status === IDENTITY_STATUS.PENDING_VERIFICATION &&
                        ` · Menunggu ${waitingHours} jam`}
                    </span>
                  </div>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <OverdueReviewBadge show={isOverdue} />
                    <StatusBadge status={item.status} />
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => setActiveId(isOpen ? null : item.id)}
                    >
                      {isOpen ? 'Tutup' : 'Tinjau'}
                    </button>
                  </div>
                </div>

                {item.isIdNumberInActiveLease && (
                  <div className="alert alert-danger">
                    <strong>⚠ NIK ganda:</strong> Nomor identitas ini sedang dipakai pada sewa aktif akun lain.
                  </div>
                )}

                {item.isIdNumberFromRiskyAccount && (
                  <div className="alert alert-warning">
                    <strong>⚠ Peringatan:</strong> Nomor identitas pernah tercatat pada akun Ditolak Final atau Nonaktif.
                  </div>
                )}

                {isOpen && (
                  <div className="grid-split" style={{ paddingTop: '0.5rem' }}>
                    <PrivateFileViewer fileUrl={item.fileUrl} fallbackLabel="Dokumen KTP" />

                    {canDecide && (
                      <div className="card-subtle stack-sm">
                        <label className="field">
                          <span className="field-label">Alasan (wajib untuk Perlu Perbaikan / Tolak Final)</span>
                          <input
                            className="input"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Contoh: Foto buram / data tidak terbaca"
                          />
                        </label>
                        <label className="field">
                          <span className="field-label">Instruksi Perbaikan (wajib untuk Perlu Perbaikan)</span>
                          <input
                            className="input"
                            value={fixInstruction}
                            onChange={(e) => setFixInstruction(e.target.value)}
                            placeholder="Contoh: Unggah ulang foto KTP dengan cahaya terang"
                          />
                        </label>
                        <div className="stack-xs">
                          {item.status === IDENTITY_STATUS.PENDING_VERIFICATION && (
                            <button
                              type="button"
                              disabled={decideMutation.isPending}
                              className="btn btn-secondary btn-block"
                              onClick={() => handleDecision(item.id, IDENTITY_STATUS.APPROVED)}
                            >
                              Setujui Identitas
                            </button>
                          )}
                          <div className="grid-2">
                            <button
                              type="button"
                              disabled={decideMutation.isPending}
                              className="btn btn-sm btn-warning btn-block"
                              onClick={() => handleDecision(item.id, IDENTITY_STATUS.NEEDS_REVISION)}
                            >
                              {item.status === IDENTITY_STATUS.APPROVED
                                ? 'Minta Pembaruan'
                                : 'Perlu Perbaikan'}
                            </button>
                            {item.status === IDENTITY_STATUS.PENDING_VERIFICATION && (
                              <button
                                type="button"
                                disabled={decideMutation.isPending}
                                className="btn btn-sm btn-danger btn-block"
                                onClick={() => {
                                  setFeedback(null);
                                  if (!reason.trim()) {
                                    setFeedback({ type: 'danger', text: 'Alasan wajib diisi untuk status Ditolak Final.' });
                                    return;
                                  }
                                  setConfirmRejectId(item.id);
                                }}
                              >
                                Tolak Final
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRejectId)}
        title="Tolak Final Identitas?"
        message="Penolakan final bersifat terminal dan pengguna tidak dapat mengunggah ulang dokumen identitas melalui aplikasi."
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
