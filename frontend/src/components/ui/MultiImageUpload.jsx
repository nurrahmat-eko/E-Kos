import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, UploadCloud, X } from 'lucide-react';
import { validateUploadFile } from '@/utils/validation.util';

export function MultiImageUpload({
  label = 'Foto Kamar (Opsional)',
  hint = 'Klik atau seret hingga 5 foto JPG/PNG · Maksimal 5 MB per foto',
  files = [],
  maxFiles = 5,
  onChange,
  onError,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleIncoming = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (files.length + incoming.length > maxFiles) {
      const msg = `Maksimal ${maxFiles} foto per kamar.`;
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    for (const file of incoming) {
      const check = validateUploadFile(file, { allowPdf: false });
      if (!check.valid) {
        const msg = `${file.name}: ${check.error}`;
        setLocalError(msg);
        onError?.(msg);
        return;
      }
    }

    setLocalError(null);
    onError?.(null);
    onChange?.([...files, ...incoming]);
  };

  const handleRemove = (idx) => {
    setLocalError(null);
    onChange?.(files.filter((_, i) => i !== idx));
  };

  const isFull = files.length >= maxFiles;

  return (
    <div className="field">
      <div className="row-between">
        {label && <span className="field-label">{label}</span>}
        <span className="badge badge-neutral">
          {files.length}/{maxFiles} foto
        </span>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (!isFull) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!isFull && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isFull) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!isFull) handleIncoming(e.dataTransfer.files);
        }}
        className={`upload-box ${files.length > 0 ? 'has-file' : ''}`}
        style={{
          borderColor: dragging ? 'var(--color-primary)' : undefined,
          background: dragging ? 'var(--color-primary-soft)' : undefined,
          opacity: isFull ? 0.7 : 1,
          cursor: isFull ? 'default' : 'pointer',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png"
          onChange={(e) => {
            handleIncoming(e.target.files);
            e.target.value = '';
          }}
          style={{ display: 'none' }}
        />

        <div className="stack-xs" style={{ alignItems: 'center' }}>
          {files.length > 0 ? (
            <ImagePlus size={20} color="var(--color-secondary)" />
          ) : (
            <UploadCloud size={22} color="var(--color-primary)" />
          )}
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            {isFull
              ? `Batas maksimal ${maxFiles} foto tercapai`
              : files.length > 0
                ? 'Tambah foto kamar lainnya'
                : 'Klik atau seret foto kamar ke sini'}
          </span>
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
            {hint}
          </span>
        </div>
      </div>

      {previews.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
            gap: '0.6rem',
            marginTop: '0.5rem',
          }}
        >
          {previews.map(({ file, url }, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="card-subtle row-between"
              style={{ padding: '0.45rem 0.55rem', gap: '0.5rem' }}
            >
              <div className="row" style={{ gap: '0.5rem', minWidth: 0 }}>
                <img
                  src={url}
                  alt={file.name}
                  style={{
                    width: 40,
                    height: 32,
                    objectFit: 'cover',
                    borderRadius: 6,
                    flexShrink: 0,
                  }}
                />
                <div className="stack-xs" style={{ minWidth: 0, gap: 0 }}>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {file.name}
                  </span>
                  <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                    {Math.max(1, Math.round(file.size / 1024))} KB
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ padding: '0.25rem' }}
                onClick={() => handleRemove(idx)}
                aria-label={`Hapus ${file.name}`}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {localError && <span className="field-error">{localError}</span>}
    </div>
  );
}

