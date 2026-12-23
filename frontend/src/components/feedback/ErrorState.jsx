import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes/routePaths';

export function ErrorState({
  title,
  message,
  onRetry,
  roomUnavailable = false,
}) {
  if (roomUnavailable) {
    return (
      <div className="rk-state-card" role="alert">
        <h2 style={{ fontSize: '1.1875rem' }}>
          {title || 'Kamar baru saja diambil'}
        </h2>
        <p className="text-muted">
          {message || 'Kamar ini sudah dipesan oleh pengguna lain. Silakan pilih kamar lain yang masih tersedia.'}
        </p>
        <Button variant="selected" to={ROUTES.ROOMS} block>
          Pilih Kamar Lain
        </Button>
      </div>
    );
  }

  return (
    <div className="rk-state-card" role="alert">
      <h2 style={{ fontSize: '1.1875rem' }}>{title || 'Data gagal dimuat'}</h2>
      <p className="text-muted">
        {message || 'Periksa koneksi internetmu lalu coba lagi.'}
      </p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry} block>
          Coba lagi
        </Button>
      )}
    </div>
  );
}
