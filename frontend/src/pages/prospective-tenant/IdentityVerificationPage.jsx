import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyIdentity, uploadIdentity } from '@/features/identities/identities.api';
import { IDENTITY_STATUS } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUpload } from '@/components/ui/FileUpload';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

export function IdentityVerificationPage() {
  const queryClient = useQueryClient();
  const { user, refreshSession } = useAuth();
  const [fullName, setFullName] = useState(user?.name || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['identity', 'me'],
    queryFn: getMyIdentity,
  });

  const uploadMutation = useMutation({
    mutationFn: uploadIdentity,
    onSuccess: async () => {
      setDocFile(null);
      setFeedback({
        type: 'success',
        text: 'Dokumen identitas berhasil dikirim ke penyimpanan privat dan kini berstatus Menunggu Verifikasi.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['identity', 'me'] }),
        refreshSession(),
      ]);
    },
    onError: (err) => {
      setFeedback({ type: 'danger', text: extractApiError(err).message });
    },
  });

  const status = data?.status || IDENTITY_STATUS.NOT_UPLOADED;
  const current = data?.current || null;
  const history = data?.history || [];

  const canUpload =
    status === IDENTITY_STATUS.NOT_UPLOADED || status === IDENTITY_STATUS.NEEDS_REVISION;

  const handleSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!docFile) {
      setFeedback({
        type: 'danger',
        text: 'Silakan pilih berkas dokumen identitas (JPG/PNG/PDF, maks. 5 MB).',
      });
      return;
    }
    uploadMutation.mutate({ fullName, phoneNumber, idNumber, documentFile: docFile });
  };

  if (isLoading) {
    return <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat status identitas...</div>;
  }

  if (isError) {
    return (
      <div className="alert alert-danger row-between">
        <span>{extractApiError(error).message}</span>
        <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Verifikasi Identitas</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Dokumen identitas disimpan di direktori privat dan hanya dapat dilihat oleh Anda serta Admin (NFR-01).
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {status === IDENTITY_STATUS.NEEDS_REVISION && current && (
        <div className="alert alert-warning">
          <div className="stack-xs">
            <strong>Perlu Perbaikan Dokumen</strong>
            {current.reason && <div>Alasan: {current.reason}</div>}
            {current.fixInstruction && <div>Instruksi: {current.fixInstruction}</div>}
          </div>
        </div>
      )}

      {status === IDENTITY_STATUS.REJECTED_FINAL && (
        <div className="alert alert-danger">
          <div className="stack-xs">
            <strong>Identitas Ditolak Final</strong>
            {current?.reason && <div>Alasan: {current.reason}</div>}
            <div>Silakan hubungi Admin secara langsung (K-04).</div>
          </div>
        </div>
      )}

      <div className="grid-split">
        <div className="card stack-md">
          <h2 style={{ fontSize: '1.15rem' }}>Data & Dokumen Identitas</h2>

          {canUpload ? (
            <form className="stack-sm" onSubmit={handleSubmit}>
              <label className="field">
                <span className="field-label">Nama Lengkap Sesuai KTP</span>
                <input
                  className="input"
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Nomor Telepon / WhatsApp</span>
                <input
                  className="input"
                  required
                  placeholder="081234567890"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Nomor Identitas (NIK / KTP)</span>
                <input
                  className="input"
                  required
                  minLength={6}
                  maxLength={32}
                  placeholder="Alfanumerik 6-32 karakter"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                />
              </label>
              <FileUpload label="Unggah Foto / Scan KTP" file={docFile} onChange={setDocFile} allowPdf />
              <button type="submit" className="btn btn-primary btn-block" disabled={uploadMutation.isPending}>
                {uploadMutation.isPending ? 'Mengunggah...' : 'Kirim Dokumen Identitas'}
              </button>
            </form>
          ) : (
            <div className="stack-sm" style={{ fontSize: '0.88rem' }}>
              <div className="card-subtle stack-xs">
                <div><strong>Nomor Identitas:</strong> <span className="font-mono">{current?.idNumber || '-'}</span></div>
                <div><strong>Versi Terkini:</strong> v{current?.version || 1}</div>
                {current?.verifiedAt && (
                  <div><strong>Diverifikasi:</strong> {formatDateTimeWIB(current.verifiedAt)}</div>
                )}
              </div>
              <PrivateFileViewer
                fileUrl={current?.fileUrl}
                fallbackLabel="Dokumen KTP Terakhir"
              />
            </div>
          )}
        </div>

        <div className="card stack-sm">
          <h2 style={{ fontSize: '1.15rem' }}>Riwayat Unggahan</h2>
          {history.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>Belum ada riwayat unggahan dokumen.</p>
          ) : (
            <div className="stack-sm">
              {history.map((item) => (
                <div key={item.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                  <div className="row-between">
                    <strong>Versi v{item.version}</strong>
                    <StatusBadge status={item.status} />
                  </div>
                  <span className="text-muted">Dikirim: {formatDateTimeWIB(item.createdAt)}</span>
                  {item.reason && <span>Alasan: {item.reason}</span>}
                  {item.fixInstruction && <span>Instruksi: {item.fixInstruction}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
