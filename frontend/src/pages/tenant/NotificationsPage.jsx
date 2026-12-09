import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/features/notifications/notifications.api';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { refreshSession } = useAuth();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'me', { page: 1, limit: 50 }],
    queryFn: () => listMyNotifications({ page: 1, limit: 50 }),
  });

  const readOneMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', 'me'] }),
        refreshSession(),
      ]);
    },
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', 'me'] }),
        refreshSession(),
      ]);
    },
  });

  const items = data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Notifikasi Portal</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Pengingat masa sewa (H-7 & H-3), tagihan, serta perubahan status transaksi Anda (BR-20).
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={readAllMutation.isPending || items.every((i) => i.isRead)}
          onClick={() => readAllMutation.mutate()}
        >
          Tandai Semua Dibaca
        </button>
      </div>

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat notifikasi...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Belum ada notifikasi untuk akun Anda.</p>
        </div>
      ) : (
        <div className="stack-sm">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.isRead && !readOneMutation.isPending) {
                  readOneMutation.mutate(n.id);
                }
              }}
              className="card stack-xs"
              style={{
                cursor: n.isRead ? 'default' : 'pointer',
                borderColor: n.isRead ? 'var(--color-border)' : 'var(--color-primary)',
                background: n.isRead ? 'var(--color-surface)' : 'var(--color-primary-soft)',
              }}
            >
              <div className="row-between">
                <strong>{n.title}</strong>
                {!n.isRead && <span className="badge badge-warning">Baru</span>}
              </div>
              <p className="text-muted" style={{ fontSize: '0.85rem' }}>{n.message}</p>
              <span className="text-muted" style={{ fontSize: '0.74rem' }}>
                {formatDateTimeWIB(n.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
