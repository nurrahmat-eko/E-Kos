export function Pagination({ meta, onPageChange }) {
  if (!meta) return null;
  const page = meta.page || 1;
  const limit = meta.limit || 20;
  const total = meta.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  if (totalPages <= 1) return null;

  return (
    <div className="row-between" style={{ paddingTop: '0.5rem' }}>
      <span className="text-muted" style={{ fontSize: '0.84rem' }}>
        Halaman {page} dari {totalPages} · {total} data
      </span>
      <div className="row" style={{ gap: '0.5rem' }}>
        <button
          type="button"
          className="btn btn-sm btn-outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Sebelumnya
        </button>
        <button
          type="button"
          className="btn btn-sm btn-outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Berikutnya →
        </button>
      </div>
    </div>
  );
}
