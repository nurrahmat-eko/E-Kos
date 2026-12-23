import { Button } from '@/components/ui/Button';

export function EmptyState({
  title = 'Belum ada data',
  description,
  actionLabel,
  actionTo,
  onAction,
  actionVariant = 'secondary',
}) {
  return (
    <div className="rk-state-card">
      <h2 style={{ fontSize: '1.1875rem' }}>{title}</h2>
      {description && <p className="text-muted">{description}</p>}
      {actionLabel && (actionTo || onAction) && (
        <Button
          variant={actionVariant}
          to={actionTo}
          onClick={onAction}
          block
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
