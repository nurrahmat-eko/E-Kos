import { Clock } from 'lucide-react';

export function OverdueReviewBadge({ show }) {
  if (!show) return null;
  return (
    <span className="badge badge-danger">
      <Clock size={12} />
      Terlambat ditinjau
    </span>
  );
}
