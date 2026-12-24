import { Clock } from 'lucide-react';

export function OverdueReviewBadge({ show }) {
  if (!show) return null;
  return (
    <span className="rk-pill rk-pill--danger">
      <Clock size={12} aria-hidden="true" />
      Terlambat ditinjau
    </span>
  );
}
