export function BottomSheet({
  title,
  statusLabel,
  subtitle,
  children,
  className = '',
}) {
  return (
    <section
      className={['rk-sheet', className].filter(Boolean).join(' ')}
      aria-live="polite"
    >
      {(title || statusLabel) && (
        <div className="row-between">
          {title && (
            <h2 style={{ fontSize: 'var(--text-h2)' }}>{title}</h2>
          )}
          {statusLabel && <strong style={{ fontSize: 'var(--text-body)' }}>{statusLabel}</strong>}
        </div>
      )}
      {subtitle && <p style={{ fontSize: 'var(--text-body)' }}>{subtitle}</p>}
      {children}
    </section>
  );
}
