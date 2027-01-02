import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listPublicRooms } from '@/features/rooms/rooms.api';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { ROOM_STATUS, STATUS_META, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { Button } from '@/components/ui/Button';
import { KeyTag } from '@/components/ui/KeyTag';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function RoomCatalogPage() {
  const { user } = useAuth();
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'rooms', { page: 1, limit: 100 }],
    queryFn: () => listPublicRooms({ page: 1, limit: 100 }),
  });

  const rooms = data?.items ?? [];
  const visibleRooms = onlyAvailable
    ? rooms.filter((r) => r.status === ROOM_STATUS.AVAILABLE)
    : rooms;

  const selectedRoom =
    visibleRooms.find((r) => r.id === selectedRoomId) || visibleRooms[0] || null;

  return (
    <>
      <div className="rk-top-bar rk-top-bar--mobile-only">
        <span className="rk-brand-title">e·kos</span>
        <span className="rk-brand-kos">{KOS_PROFILE.name}</span>
      </div>

      {user && (
        <div className="rk-mobile-only">
          <Button
            variant="secondary"
            size="sm"
            to={
              user.role === USER_ROLE.ADMIN
                ? ROUTES.ADMIN_DASHBOARD
                : ROUTES.PORTAL_DASHBOARD
            }
          >
            {user.role === USER_ROLE.ADMIN
              ? '‹ Kembali ke Admin'
              : '‹ Kembali ke Portal'}
          </Button>
        </div>
      )}

      <div className="rk-catalog-head">
        <h1 className="rk-h1">
          Ambil satu
          <br />
          kunci.
        </h1>

        <div className="row" style={{ gap: 10 }}>
          <Button
            variant={!onlyAvailable ? 'selected' : 'surface'}
            ariaPressed={!onlyAvailable}
            onClick={() => setOnlyAvailable(false)}
          >
            Semua
          </Button>
          <Button
            variant={onlyAvailable ? 'selected' : 'surface'}
            ariaPressed={onlyAvailable}
            onClick={() => setOnlyAvailable(true)}
          >
            Tersedia saja
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={160} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : visibleRooms.length === 0 ? (
        <EmptyState
          title={onlyAvailable ? 'Belum ada kunci kosong' : 'Belum ada kamar'}
          description={
            onlyAvailable
              ? 'Semua kamar sedang terisi. Coba lagi nanti.'
              : 'Pengelola belum menambahkan kamar ke katalog.'
          }
          actionLabel={onlyAvailable ? 'Lihat semua kamar' : undefined}
          onAction={onlyAvailable ? () => setOnlyAvailable(false) : undefined}
          actionVariant="secondary"
        />
      ) : (
        <div className="rk-catalog-layout">
          <div className="rk-rack" role="group" aria-label="Rak kunci kamar">
            {visibleRooms.map((room) => {
              const statusLabel = STATUS_META[room.status]?.label || room.status;
              return (
                <KeyTag
                  key={room.id}
                  roomNumber={room.roomNumber}
                  statusLabel={statusLabel}
                  available={room.status === ROOM_STATUS.AVAILABLE}
                  selected={selectedRoom?.id === room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                />
              );
            })}
          </div>

          {selectedRoom && (
            <div className="rk-catalog-summary">
              <BottomSheet
                title={`Kamar ${selectedRoom.roomNumber}`}
                statusLabel={STATUS_META[selectedRoom.status]?.label || selectedRoom.status}
                subtitle={
                  selectedRoom.monthlyPrice
                    ? `Tipe ${selectedRoom.roomType?.name || 'Kamar'} · ${formatIDR(selectedRoom.monthlyPrice)} / bulan`
                    : `Tipe ${selectedRoom.roomType?.name || 'Kamar'} · Harga belum ditetapkan`
                }
              >
                <Button variant="primary" block to={`/rooms/${selectedRoom.id}`}>
                  Buka kamar ini →
                </Button>
              </BottomSheet>
            </div>
          )}
        </div>
      )}
    </>
  );
}
