export function KeyTag({
  roomNumber,
  statusLabel,
  available = false,
  selected = false,
  onClick,
}) {
  const classes = [
    'rk-key',
    available ? 'rk-key--available' : '',
    selected ? 'rk-key--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="rk-key-wrap">
      <div className="rk-key-stem" aria-hidden="true" />
      <button
        type="button"
        className={classes}
        aria-pressed={selected}
        onClick={onClick}
      >
        <span className="rk-key-hole" aria-hidden="true" />
        <span className="rk-key-code">{roomNumber}</span>
        <span className="rk-key-status">{statusLabel}</span>
      </button>
    </div>
  );
}
