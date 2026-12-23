const VARIANT_CLASSES = {
  surface: '',
  dark: 'rk-card--dark',
  accent: 'rk-card--accent',
  info: 'rk-card--info',
  muted: 'rk-card--muted',
};

export function Card({
  variant = 'surface',
  compact = false,
  as: Component = 'div',
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'rk-card',
    VARIANT_CLASSES[variant] || '',
    compact ? 'rk-card--compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...rest}>
      {children}
    </Component>
  );
}
