import { usePrivateFile } from '@/hooks/usePrivateFile';
import { FileText, Download, Lock } from 'lucide-react';

export function PrivateFileViewer({ category, filename, fallbackLabel = 'Dokumen Privat' }) {
  const { url, contentType, isLoading, error } = usePrivateFile(category, filename);

  if (!filename) {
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
        <strong>{filename}</strong>
        <span className="text-muted">
          Dilindungi endpoint privat <code>/api/v1/files/{category}/{filename}</code> (cookie auth + proteksi IDOR).
        </span>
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
          style={{ width: '100%', height: 280, borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}
        />
      ) : (
        <img
          src={url}
          alt={fallbackLabel}
          style={{ borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', maxHeight: 280, objectFit: 'contain', margin: '0 auto' }}
        />
      )}
      <a href={url} download={filename} className="btn btn-sm btn-outline">
        <Download size={14} /> Unduh Berkas
      </a>
    </div>
  );
}
