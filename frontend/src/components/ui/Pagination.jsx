import { Button } from '@/components/ui/Button';

export function Pagination({ meta, onPageChange }) {
  if (!meta) return null;
  const page = meta.page || 1;
  const limit = meta.limit || 20;
  const total = meta.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (totalPages <= 1) return null;

  return (
    <div className="rk-row" style={{ paddingTop: 4 }}>
      <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
        Halaman {page} dari {totalPages} · {total} data
      </span>
      <div className="rk-inline">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Sebelumnya
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Berikutnya →
        </Button>
      </div>
    </div>
  );
}
