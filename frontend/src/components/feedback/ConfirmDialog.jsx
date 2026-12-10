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
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(44, 34, 30, 0.45)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onCancel}
    >
      <div
        className="card-lg stack-md"
        style={{ width: '100%', maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="stack-xs">
          <h2 style={{ fontSize: '1.15rem' }}>{title}</h2>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>{message}</p>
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
