import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPublicRoom } from '@/features/rooms/rooms.api';
import { resolvePublicFileUrl } from '@/services/fileService';
import { RENTAL_DURATIONS, STATUS_META, USER_ROLE } from '@/constants/enums';
import {
  calculateEffectiveMonthlyPrice,
  calculateTotalRent,
  formatIDR,
} from '@/utils/currency.util';
import { getRentActionState } from '@/utils/rentAction.util';
import { extractApiError } from '@/utils/error.util';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { ArchImage } from '@/components/ui/ArchImage';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';

export function RoomDetailPage() {
  const { id } = useParams();
  const { user, isActiveTenant, identityStatus } = useAuth();
  const [duration, setDuration] = useState(6);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);

  useEffect(() => {
    setActivePhotoIdx(0);
    setDescExpanded(false);
    setDuration(6);
  }, [id]);

  const { data: room, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'rooms', id],
    queryFn: () => getPublicRoom(id),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <Skeleton rows={3} mediaHeight={260} />;
  }

  if (isError || !room) {
    return (
      <>
        <div className="rk-top-bar">
          <Button variant="surface" size="sm" to={ROUTES.ROOMS}>
            ‹ Rak kunci
          </Button>
        </div>
        <ErrorState
          message={error ? extractApiError(error).message : 'Kamar tidak ditemukan.'}
          onRetry={() => refetch()}
        />
      </>
    );
  }

  const discountMap = Object.fromEntries(
    (room.discounts || []).map((d) => [d.durationMonths, d.discountPercent])
  );
  const hasPrice = typeof room.monthlyPrice === 'number' && room.monthlyPrice > 0;

  const computePricing = (months) => {
    const simItem = (room.priceSimulation || []).find(
      (s) => s.durationMonths === months
    );
    const simTotal = simItem ? (simItem.total ?? simItem.totalAmount) : undefined;
    if (simItem && typeof simTotal === 'number') {
      const subtotal = room.monthlyPrice * months;
      return {
        subtotal,
        discountPercent: Number(simItem.discountPercent || 0),
        discountAmount: subtotal - simTotal,
        total: simTotal,
      };
    }
    return calculateTotalRent(
      room.monthlyPrice || 0,
      months,
      discountMap[months] || 0
    );
  };

  const pricing = computePricing(duration);
  const photos = room.photos || [];
  const statusLabel = STATUS_META[room.status]?.label || room.status;
  const metaParts = [
    room.roomType?.name,
    ...(room.roomType?.facilities || []),
  ].filter(Boolean);
  const description = String(room.roomType?.description || '').trim();
  const isLongDesc = description.length > 120;

  const rentAction = getRentActionState({
    room,
    user,
    isActiveTenant,
    identityStatus,
    duration,
  });

  return (
    <>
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

      <div className="rk-top-bar">
        <Button variant="surface" size="sm" to={ROUTES.ROOMS}>
          ‹ Rak kunci
        </Button>
        <strong style={{ fontSize: 'var(--text-body)' }}>{statusLabel}</strong>
      </div>

      <div className="rk-detail-layout">
        <div className="rk-detail-media">
          <ArchImage
            variant="hero"
            height={300}
            src={resolvePublicFileUrl(photos[activePhotoIdx])}
            alt={`Foto kamar ${room.roomNumber}`}
            fallbackLabel={`Kamar ${room.roomNumber}`}
          />

          {photos.length > 1 && (
            <div className="rk-g3" role="group" aria-label="Galeri foto kamar">
              {photos.slice(0, 6).map((photo, idx) => (
                <button
                  key={photo}
                  type="button"
                  aria-pressed={idx === activePhotoIdx}
                  aria-label={`Lihat foto ${idx + 1}`}
                  className={`rk-thumb-btn ${idx === activePhotoIdx ? 'is-active' : ''}`}
                  onClick={() => setActivePhotoIdx(idx)}
                >
                  <ArchImage
                    variant="thumb"
                    height={70}
                    src={resolvePublicFileUrl(photo)}
                    alt={`Foto ${idx + 1} kamar ${room.roomNumber}`}
                    fallbackLabel={`Foto ${idx + 1}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rk-detail-info">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h1 className="rk-h1">Kamar {room.roomNumber}</h1>
            {metaParts.length > 0 && <p>{metaParts.join(' · ')}</p>}
            {description && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <p className={!descExpanded && isLongDesc ? 'rk-desc-clamp' : undefined}>
                  {description}
                </p>
                {isLongDesc && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded((v) => !v)}
                    style={{
                      alignSelf: 'flex-start',
                      background: 'transparent',
                      border: 0,
                      padding: '8px 0',
                      minHeight: 44,
                      fontWeight: 600,
                      color: 'var(--color-primary)',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    {descExpanded ? 'Sembunyikan' : 'Selengkapnya'}
                  </button>
                )}
              </div>
            )}
          </div>

          {hasPrice && (
            <>
              <h2 className="rk-h2">Bandingkan lama sewa</h2>

              <div
                className="rk-g3"
                style={{ alignItems: 'stretch' }}
                role="group"
                aria-label="Pilih lama sewa"
              >
                {RENTAL_DURATIONS.map((months) => {
                  const isSelected = duration === months;
                  const perMonth = calculateEffectiveMonthlyPrice(
                    room.monthlyPrice,
                    months,
                    discountMap[months] || 0
                  );
                  return (
                    <button
                      key={months}
                      type="button"
                      aria-pressed={isSelected}
                      className={`rk-dur-btn ${isSelected ? 'is-active' : ''}`}
                      onClick={() => setDuration(months)}
                    >
                      <span>{months} bulan</span>
                      <span className="rk-dur-price tabular">{formatIDR(perMonth)}</span>
                      <span className="rk-dur-sub">per bulan</span>
                    </button>
                  );
                })}
              </div>

              <div className="rk-top-bar">
                <span>Total dibayar</span>
                <h2 className="rk-h2 tabular">{formatIDR(pricing.total)}</h2>
              </div>

              <p>
                {pricing.discountPercent > 0
                  ? `Hemat ${formatIDR(pricing.discountAmount)} (diskon ${pricing.discountPercent}%)`
                  : 'Tanpa diskon'}
              </p>

              <p className="text-muted" style={{ fontSize: 'var(--text-small)' }}>
                Harga per bulan hanya informasi; total dibayar yang mengikat.
              </p>
            </>
          )}

          <Button
            variant={rentAction.variant}
            size="cta"
            block
            to={rentAction.to}
            disabled={rentAction.disabled}
          >
            {rentAction.label}
          </Button>
        </div>
      </div>
    </>
  );
}
