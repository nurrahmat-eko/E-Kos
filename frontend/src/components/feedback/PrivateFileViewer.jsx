import { usePrivateFile } from '@/hooks/usePrivateFile';
import { FileText, Download, Lock } from 'lucide-react';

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

  const displayTarget = fileUrl || (category && filename ? `/api/v1/files/${category}/${filename}` : null);
  const downloadName =
    filename || (fileUrl ? fileUrl.split('/').pop() : 'dokumen-ekos');

  if (!displayTarget) {
    return (
      <div className="card-subtle" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
        <Lock size={16} style={{ margin: '0 auto 0.35rem' }} />
        <div>{fallbackLabel} belum tersedia.</div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="card-subtle" style={{ fontSize: '0.82rem' }}>Memuat berkas privat...</div>;
  }

  if (error || !url) {
    return (
      <div className="card-subtle stack-xs" style={{ textAlign: 'center', fontSize: '0.8rem' }}>
        <FileText size={18} style={{ margin: '0 auto' }} color="var(--color-secondary)" />
        <strong>{downloadName}</strong>
        <span className="text-muted">{error || 'Berkas privat tidak tersedia.'}</span>
      </div>
    );
  }

  const isPdf = contentType?.includes('pdf');
  return (
    <div className="stack-sm">
      {isPdf ? (
        <iframe
          src={url}
          title={fallbackLabel}
          style={{
            width: '100%',
            height: 280,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
          }}
        />
      ) : (
        <img
          src={url}
          alt={fallbackLabel}
          style={{
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            maxHeight: 280,
            objectFit: 'contain',
            margin: '0 auto',
          }}
        />
      )}
      <a href={url} download={downloadName} className="btn btn-sm btn-outline">
        <Download size={14} /> Unduh Berkas
      </a>
    </div>
  );
}
