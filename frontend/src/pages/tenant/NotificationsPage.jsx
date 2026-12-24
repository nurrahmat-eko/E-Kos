import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/features/notifications/notifications.api';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function resolveNotificationTarget(notification) {
  const type = String(notification?.type || '').toUpperCase();
  const ref = notification?.referenceId;

  if (type.startsWith('PAYMENT')) {
    return ref ? `/portal/payments/${ref}/receipt` : ROUTES.PORTAL_PAYMENTS;
  }
  if (type.startsWith('IDENTITY')) return ROUTES.PORTAL_IDENTITY;
  if (type.startsWith('REFUND')) return ROUTES.PORTAL_REFUNDS;
  if (type.startsWith('BILL')) return ROUTES.PORTAL_BILLS;
  if (type.startsWith('COMPLAINT')) return ROUTES.PORTAL_COMPLAINTS;
  if (type.startsWith('LEASE') || type.startsWith('RENEWAL')) return ROUTES.PORTAL_LEASE;
  return null;
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [page, setPage] = useState(1);
  const [mutationError, setMutationError] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'me', { page, limit: 20 }],
    queryFn: () => listMyNotifications({ page, limit: 20 }),
  });

  const readOneMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: async () => {
      setMutationError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', 'me'] }),
        refreshSession(),
      ]);
    },
    onError: (err) => setMutationError(extractApiError(err).message),
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      setMutationError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', 'me'] }),
        refreshSession(),
      ]);
    },
    onError: (err) => setMutationError(extractApiError(err).message),
  });

  const items = data?.items ?? [];

  const handleOpenNotification = (notification) => {
    if (!notification.isRead && !readOneMutation.isPending) {
      readOneMutation.mutate(notification.id);
    }
    const target = resolveNotificationTarget(notification);
    if (target) {
      navigate(target);
    }
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Notifikasi Portal
          </h1>
          <p className="text-muted">
            Pengingat masa sewa, tagihan layanan, serta pembaruan status transaksi Anda.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={items.every((i) => i.isRead)}
          loading={readAllMutation.isPending}
          onClick={() => readAllMutation.mutate()}
        >
          Tandai Semua Dibaca
        </Button>
      </div>

      {mutationError && (
        <div className="alert alert-danger" role="alert">
          {mutationError}
        </div>
      )}

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={60} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada notifikasi"
          description="Pemberitahuan penting mengenai akun dan sewa Anda akan muncul di sini."
        />
      ) : (
        <div className="stack-sm">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleOpenNotification(n)}
              className="rk-card stack-xs"
              style={{
                width: '100%',
                textAlign: 'left',
                cursor: 'pointer',
                border: n.isRead
                  ? '1px solid var(--color-border-subtle)'
                  : '1.5px solid var(--color-primary)',
                background: n.isRead ? 'var(--color-surface)' : 'var(--color-primary-soft)',
              }}
            >
              <div className="row-between" style={{ width: '100%' }}>
                <strong>{n.title}</strong>
                {!n.isRead && <span className="badge badge-warning">Baru</span>}
              </div>
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>{n.message}</p>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                {formatDateTimeWIB(n.createdAt)}
              </span>
            </button>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
