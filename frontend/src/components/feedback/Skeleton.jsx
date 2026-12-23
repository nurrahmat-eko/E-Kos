export function Skeleton({ rows = 2, mediaHeight = 120, className = '' }) {
  return (
    <div
      className={['rk-state-card', className].filter(Boolean).join(' ')}
      aria-busy="true"
      aria-live="polite"
    >
      {mediaHeight > 0 && (
        <div
          className="rk-skeleton-bar"
          style={{ height: mediaHeight }}
          aria-hidden="true"
        />
      )}
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="rk-skeleton-bar"
          style={{
            height: 18,
            width: idx === rows - 1 ? '72%' : '100%',
          }}
          aria-hidden="true"
        />
      ))}
      <span className="rk-sr-only">Memuat data...</span>
    </div>
  );
}
