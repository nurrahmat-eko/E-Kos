import { STATUS_META } from '@/constants/enums';

export function StatusBadge({ status, labelOverride, variantOverride }) {
  const meta = STATUS_META[status] || { label: status, variant: 'neutral' };
  const label = labelOverride || meta.label;
  const variant = variantOverride || meta.variant;

  return (
    <span className={`rk-pill rk-pill--${variant}`}>
      <span className="rk-pill-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
