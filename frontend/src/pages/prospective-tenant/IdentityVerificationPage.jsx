import { useState } from 'react';
import { DEMO_IDENTITY } from '@/services/demoData';
import { IDENTITY_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUpload } from '@/components/ui/FileUpload';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

export function IdentityVerificationPage() {
  const [identity, setIdentity] = useState(DEMO_IDENTITY);
  const [fullName, setFullName] = useState(DEMO_IDENTITY.fullName);
  const [phoneNumber, setPhoneNumber] = useState(DEMO_IDENTITY.phoneNumber);
  const [idNumber, setIdNumber] = useState(DEMO_IDENTITY.idNumber);
  const [docFile, setDocFile] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const canUpload =
    identity.status === IDENTITY_STATUS.NOT_UPLOADED ||
    identity.status === IDENTITY_STATUS.NEEDS_REVISION;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!docFile) {
      setFeedback({ type: 'danger', text: 'Silakan pilih berkas dokumen identitas (JPG/PNG/PDF, maks. 5 MB).' });
      return;
    }
    const nextVersion = (identity.history[0]?.version || 0) + 1;
    setIdentity((prev) => ({
      ...prev,
      fullName,
      phoneNumber,
      idNumber,
      status: IDENTITY_STATUS.PENDING_VERIFICATION,
      history: [
        {
          id: `id-v${nextVersion}`,
          version: nextVersion,
          status: IDENTITY_STATUS.PENDING_VERIFICATION,
          submittedAt: new Date().toISOString(),
          fileName: docFile.name,
        },
        ...prev.history,
      ],
    }));
    setFeedback({
      type: 'success',
      text: 'Dokumen identitas berhasil dikirim ke penyimpanan privat dan kini berstatus Menunggu Verifikasi.',
    });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Verifikasi Identitas</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Dokumen identitas disimpan di direktori privat dan hanya dapat dilihat oleh Anda serta Admin (NFR-01).
          </p>
        </div>
        <StatusBadge status={identity.status} />
      </div>

      {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>}

      {identity.status === IDENTITY_STATUS.NEEDS_REVISION && (
        <div className="alert alert-warning">
          <div className="stack-xs">
            <strong>Perlu Perbaikan Dokumen</strong>
            <div>Alasan: {identity.reason}</div>
            <div>Instruksi: {identity.fixInstruction}</div>
          </div>
        </div>
      )}

      {identity.status === IDENTITY_STATUS.REJECTED_FINAL && (
        <div className="alert alert-danger">
          Identitas Anda berstatus <strong>Ditolak Final</strong>. Silakan hubungi Admin secara langsung (K-04).
        </div>
      )}

      <div className="grid-split">
        <div className="card stack-md">
          <h2 style={{ fontSize: '1.15rem' }}>Data & Dokumen Identitas</h2>

          {canUpload ? (
            <form className="stack-sm" onSubmit={handleSubmit}>
              <label className="field">
                <span className="field-label">Nama Lengkap Sesuai KTP</span>
                <input className="input" required minLength={2} maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Nomor Telepon / WhatsApp</span>
                <input className="input" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
              </label>
              <label className="field">
                <span className="field-label">Nomor Identitas (NIK / KTP)</span>
                <input className="input" required minLength={6} maxLength={32} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
              </label>
              <FileUpload label="Unggah Foto / Scan KTP" file={docFile} onChange={setDocFile} allowPdf />
              <button type="submit" className="btn btn-primary btn-block">
                Kirim Dokumen Identitas
              </button>
            </form>
          ) : (
            <div className="stack-sm" style={{ fontSize: '0.88rem' }}>
              <div className="card-subtle stack-xs">
                <div><strong>Nama:</strong> {identity.fullName}</div>
                <div><strong>Telepon:</strong> {identity.phoneNumber}</div>
                <div><strong>Nomor Identitas:</strong> <span className="font-mono">{identity.idNumber}</span></div>
              </div>
              <PrivateFileViewer
                category="identities"
                filename={identity.history[0]?.fileName}
                fallbackLabel="Dokumen KTP Terakhir"
              />
            </div>
          )}
        </div>

        <div className="card stack-sm">
          <h2 style={{ fontSize: '1.15rem' }}>Riwayat Unggahan</h2>
          <div className="stack-sm">
            {identity.history.map((item) => (
              <div key={item.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                <div className="row-between">
                  <strong>Versi v{item.version}</strong>
                  <StatusBadge status={item.status} />
                </div>
                <span className="text-muted">Dikirim: {formatDateTimeWIB(item.submittedAt)}</span>
                {item.reason && <span>Alasan: {item.reason}</span>}
                {item.fixInstruction && <span>Instruksi: {item.fixInstruction}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
