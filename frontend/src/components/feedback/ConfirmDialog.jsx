import { useEffect, useId } from 'react';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  variant = 'danger',
  isPending = false,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open || isPending) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isPending, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(16, 42, 40, 0.45)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={() => {
        if (!isPending) onCancel?.();
      }}
    >
      <div
        className="card-lg stack-md"
        style={{ width: '100%', maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="stack-xs">
          <h2 id={titleId} style={{ fontSize: '1.25rem' }}>{title}</h2>
          <p id={descId} className="text-muted" style={{ fontSize: '0.88rem' }}>{message}</p>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={isPending}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-sm btn-${variant}`}
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
