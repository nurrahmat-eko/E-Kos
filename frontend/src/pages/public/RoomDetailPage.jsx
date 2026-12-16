import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check } from 'lucide-react';
import { getPublicRoom } from '@/features/rooms/rooms.api';
import { resolvePublicFileUrl } from '@/services/fileService';
import { IDENTITY_STATUS, RENTAL_DURATIONS, ROOM_STATUS, USER_ROLE } from '@/constants/enums';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

export function RoomDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isActiveTenant, identityStatus } = useAuth();
  const [duration, setDuration] = useState(6);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const { data: room, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'rooms', id],
    queryFn: () => getPublicRoom(id),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Memuat detail kamar...
        </div>
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="container page-section stack-md">
        <Link to={ROUTES.ROOMS} className="row text-primary" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
          <ArrowLeft size={16} /> Kembali ke Katalog
        </Link>
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const discountMap = Object.fromEntries(
    (room.discounts || []).map((d) => [d.durationMonths, d.discountPercent])
  );
  const simItem = (room.priceSimulation || []).find((s) => s.durationMonths === duration);
  const hasPrice = typeof room.monthlyPrice === 'number' && room.monthlyPrice > 0;
  const pricing = simItem
    ? {
        subtotal: room.monthlyPrice * duration,
        discountPercent: simItem.discountPercent,
        discountAmount: room.monthlyPrice * duration - simItem.totalAmount,
        total: simItem.totalAmount,
      }
    : calculateTotalRent(room.monthlyPrice || 0, duration, discountMap[duration] || 0);

  const isAvailable = room.status === ROOM_STATUS.AVAILABLE && hasPrice;
  const photos = room.photos || [];

  const renderActionCta = () => {
    if (!hasPrice) {
      return (
        <button type="button" className="btn btn-outline btn-block" disabled>
          Harga Kamar Belum Ditetapkan Admin
        </button>
      );
    }

    if (!isAvailable) {
      return (
        <button type="button" className="btn btn-outline btn-block" disabled>
          Kamar Tidak Tersedia untuk Disewa
        </button>
      );
    }

    if (!user) {
      return (
        <Link
          to={ROUTES.LOGIN}
          state={{ from: { pathname: location.pathname + location.search } }}
          className="btn btn-primary btn-block"
        >
          Masuk untuk Menyewa Kamar Ini
        </Link>
      );
    }

    if (user.role === USER_ROLE.ADMIN) {
      return (
        <Link to={ROUTES.ADMIN_ROOMS} className="btn btn-secondary btn-block">
          Kelola Kamar di Portal Admin
        </Link>
      );
    }

    if (isActiveTenant) {
      return (
        <div className="stack-xs">
          <button type="button" className="btn btn-outline btn-block" disabled>
            Anda Sudah Memiliki Sewa Aktif
          </button>
          <span className="text-muted" style={{ fontSize: '0.76rem', textAlign: 'center' }}>
            Satu penyewa hanya dapat memiliki satu kamar aktif.
          </span>
        </div>
      );
    }

    if (identityStatus !== IDENTITY_STATUS.APPROVED) {
      return (
        <Link to={ROUTES.PORTAL_IDENTITY} className="btn btn-warning btn-block">
          Verifikasi Identitas Terlebih Dahulu
        </Link>
      );
    }

    return (
      <button
        type="button"
        className="btn btn-primary btn-block"
        onClick={() => navigate(`/portal/checkout/${room.id}?duration=${duration}`)}
      >
        Sewa Kamar Ini ({duration} Bulan)
      </button>
    );
  };

  return (
    <div className="container page-section stack-md">
      <Link to={ROUTES.ROOMS} className="row text-primary" style={{ fontSize: '0.86rem', fontWeight: 600, width: 'fit-content' }}>
        <ArrowLeft size={16} /> Kembali ke Katalog Kamar
      </Link>

      <div className="grid-split">
        <div className="stack-md">
          <div className="card stack-sm" style={{ padding: '0.6rem' }}>
            <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', aspectRatio: '16 / 10' }}>
              {photos[activePhotoIdx] ? (
                <img
                  src={resolvePublicFileUrl(photos[activePhotoIdx])}
                  alt={`Kamar ${room.roomNumber}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <RoomIllustration accent="#E9D9C8" label={`Kamar ${room.roomNumber}`} />
              )}
            </div>
            {photos.length > 1 && (
              <div className="row" style={{ overflowX: 'auto' }}>
                {photos.map((p, idx) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    style={{
                      padding: 0,
                      border: idx === activePhotoIdx ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                      borderRadius: 8,
                      overflow: 'hidden',
                      width: 68,
                      height: 48,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <img src={resolvePublicFileUrl(p)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card stack-md">
            <div className="row-between">
              <div>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {room.roomType?.name}
                </div>
                <h1 style={{ fontSize: '1.65rem', marginTop: '0.2rem' }}>Kamar {room.roomNumber}</h1>
              </div>
              <StatusBadge status={room.status} />
            </div>

            {room.roomType?.description && (
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                {room.roomType.description}
              </p>
            )}

            <div className="stack-xs">
              <strong style={{ fontSize: '0.88rem' }}>Fasilitas Kamar</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {(room.roomType?.facilities || []).length > 0 ? (
                  room.roomType.facilities.map((fac) => (
                    <span key={fac} className="chip">
                      <Check size={12} /> {fac}
                    </span>
                  ))
                ) : (
                  <span className="text-muted" style={{ fontSize: '0.82rem' }}>Belum ada daftar fasilitas.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Kartu simulasi harga */}
        <div className="card-lg stack-md">
          <div>
            <div className="text-muted" style={{ fontSize: '0.78rem' }}>Harga Bulanan</div>
            <div className="tabular text-primary" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {hasPrice ? (
                <>
                  {formatIDR(room.monthlyPrice)}
                  <span className="text-muted" style={{ fontSize: '0.85rem', fontWeight: 400 }}> / bulan</span>
                </>
              ) : (
                'Belum ditetapkan'
              )}
            </div>
          </div>

          {hasPrice && (
            <>
              <div className="stack-xs">
                <span className="field-label">Pilih Periode Sewa</span>
                <div className="segmented segmented-3">
                  {RENTAL_DURATIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDuration(m)}
                      className={`segmented-btn ${duration === m ? 'active' : ''}`}
                    >
                      <div>{m} Bln</div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 500 }}>
                        {discountMap[m] ? `Diskon ${discountMap[m]}%` : 'Normal'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card-subtle stack-xs" style={{ fontSize: '0.85rem' }}>
                <div className="row-between">
                  <span className="text-muted">
                    {formatIDR(room.monthlyPrice)} × {duration} bulan
                  </span>
                  <span className="tabular">{formatIDR(pricing.subtotal)}</span>
                </div>
                <div className="row-between text-secondary">
                  <span>Diskon jangka panjang ({pricing.discountPercent}%)</span>
                  <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
                </div>
                <hr className="divider-dashed" style={{ margin: '0.4rem 0' }} />
                <div className="row-between" style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  <span>Total Sewa (Bulat IDR)</span>
                  <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
                </div>
              </div>
            </>
          )}

          {renderActionCta()}

          <p className="text-muted" style={{ fontSize: '0.76rem', textAlign: 'center' }}>
            Penyewaan dilakukan langsung pada kamar Tersedia, tanpa booking atau DP.
          </p>
        </div>
      </div>
    </div>
  );
}
