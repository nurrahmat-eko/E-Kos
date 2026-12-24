import { useEffect, useId } from 'react';
import { Button } from '@/components/ui/Button';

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

  const mappedVariant =
    variant === 'danger'
      ? 'danger'
      : variant === 'secondary'
        ? 'selected'
        : variant === 'outline'
          ? 'secondary'
          : 'primary';

  return (
    <div
      className="rk-account-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClick={() => {
        if (!isPending) onCancel?.();
      }}
    >
      <div
        className="rk-account-sheet"
        style={{ maxWidth: 420 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rk-stack-xs">
          <h2 id={titleId} className="rk-h2">
            {title}
          </h2>
          <p id={descId} className="text-muted" style={{ fontSize: '0.875rem' }}>
            {message}
          </p>
        </div>
        <div className="rk-grid-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            block
            disabled={isPending}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={mappedVariant}
            size="sm"
            block
            loading={isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Memproses...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
