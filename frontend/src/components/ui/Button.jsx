import { Link } from 'react-router-dom';

const VARIANT_CLASSES = {
  primary: 'rk-btn--primary',
  selected: 'rk-btn--selected',
  secondary: 'rk-btn--secondary',
  surface: 'rk-btn--surface',
  muted: 'rk-btn--muted',
  danger: 'rk-btn--danger',
  ghost: 'rk-btn--ghost',
};

const SIZE_CLASSES = {
  sm: 'rk-btn--sm',
  md: 'rk-btn--md',
  cta: 'rk-btn--cta',
};

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  disabled = false,
  to,
  type = 'button',
  className = '',
  ariaPressed,
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;
  const classes = [
    'rk-btn',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    block ? 'rk-btn--block' : '',
    loading ? 'rk-btn--loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to && !isDisabled) {
    return (
      <Link to={to} className={classes} aria-pressed={ariaPressed} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-pressed={ariaPressed}
      {...rest}
    >
      {loading && <span className="rk-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
