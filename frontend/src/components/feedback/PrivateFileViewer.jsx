import { usePrivateFile } from '@/hooks/usePrivateFile';
import { Download, FileText, Lock } from 'lucide-react';

export function PrivateFileViewer({
  fileUrl,
  category,
  filename,
  fallbackLabel = 'Dokumen Privat',
}) {
  const { url, contentType, isLoading, error } = usePrivateFile(
    fileUrl || category,
    fileUrl ? undefined : filename
  );

  const displayTarget =
    fileUrl || (category && filename ? `/api/v1/files/${category}/${filename}` : null);
  const downloadName = filename || (fileUrl ? fileUrl.split('/').pop() : 'dokumen-ekos');

  if (!displayTarget) {
    return (
      <div className="rk-subcard" style={{ textAlign: 'center', fontSize: '0.8125rem' }}>
        <Lock size={16} style={{ margin: '0 auto 2px' }} aria-hidden="true" />
        <div>{fallbackLabel} belum tersedia.</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rk-subcard" style={{ fontSize: '0.8125rem' }}>
        Memuat berkas privat...
      </div>
    );
  }

  if (error || !url) {
    return (
      <div
        className="rk-subcard"
        style={{ textAlign: 'center', fontSize: '0.8125rem', alignItems: 'center' }}
      >
        <FileText size={18} color="var(--color-primary)" aria-hidden="true" />
        <strong>{downloadName}</strong>
        <span className="text-muted">{error || 'Berkas privat tidak tersedia.'}</span>
      </div>
    );
  }

  const isPdf = contentType?.includes('pdf');
  return (
    <div className="rk-stack-sm">
      {isPdf ? (
        <iframe
          src={url}
          title={fallbackLabel}
          style={{
            width: '100%',
            height: 280,
            borderRadius: 16,
            border: '1px solid var(--color-border)',
          }}
        />
      ) : (
        <img
          src={url}
          alt={fallbackLabel}
          style={{
            borderRadius: 16,
            border: '1px solid var(--color-border)',
            maxHeight: 280,
            objectFit: 'contain',
            margin: '0 auto',
          }}
        />
      )}
      <a href={url} download={downloadName} className="rk-btn rk-btn--secondary rk-btn--sm">
        <Download size={14} aria-hidden="true" /> Unduh Berkas
      </a>
    </div>
  );
}
