import { useRef, useState } from 'react';
import { FileCheck2, UploadCloud, X } from 'lucide-react';
import { validateUploadFile } from '@/utils/validation.util';

export function FileUpload({
  label = 'Unggah Berkas',
  hint = 'JPG, PNG, atau PDF · Maksimal 5 MB',
  allowPdf = true,
  file,
  onChange,
  error: externalError,
}) {
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState(null);

  const handleSelect = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const result = validateUploadFile(selected, { allowPdf });
    if (!result.valid) {
      setLocalError(result.error);
      onChange?.(null);
      return;
    }
    setLocalError(null);
    onChange?.(selected);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    if (inputRef.current) inputRef.current.value = '';
    setLocalError(null);
    onChange?.(null);
  };

  const errMsg = externalError || localError;
  const accept = allowPdf ? '.jpg,.jpeg,.png,.pdf' : '.jpg,.jpeg,.png';

  return (
    <div className="rk-field">
      {label && <span className="rk-field-label">{label}</span>}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`rk-upload-box ${file ? 'has-file' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleSelect}
          style={{ display: 'none' }}
        />
        {file ? (
          <div className="rk-row" style={{ flexWrap: 'nowrap', minWidth: 0 }}>
            <div className="rk-inline" style={{ flexWrap: 'nowrap', minWidth: 0, flex: 1 }}>
              <FileCheck2 size={18} color="var(--color-primary)" style={{ flexShrink: 0 }} />
              <span
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  minWidth: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
              </span>
            </div>
            <button
              type="button"
              className="rk-btn rk-btn--ghost rk-btn--sm"
              onClick={handleClear}
              aria-label="Hapus berkas"
              style={{ flexShrink: 0 }}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="rk-stack-xs" style={{ alignItems: 'center' }}>
            <UploadCloud size={22} color="var(--color-primary)" aria-hidden="true" />
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Klik untuk memilih berkas</span>
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>
              {hint}
            </span>
          </div>
        )}
      </div>
      {errMsg && (
        <span className="rk-field-error" role="alert">
          {errMsg}
        </span>
      )}
    </div>
  );
}
