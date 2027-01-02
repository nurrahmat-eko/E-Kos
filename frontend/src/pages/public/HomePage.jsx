import { useQuery } from '@tanstack/react-query';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { ROOM_STATUS } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { listPublicRooms } from '@/features/rooms/rooms.api';
import { calculateEffectiveMonthlyPrice, formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { ArchImage } from '@/components/ui/ArchImage';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

const STEPS = [
  { num: '1', title: 'Daftar', desc: 'Email dan password', cls: 'rk-step-card--1' },
  { num: '2', title: 'Verifikasi', desc: 'Unggah identitasmu', cls: 'rk-step-card--2' },
  { num: '3', title: 'Ambil kunci', desc: 'Pilih kamar, lalu bayar', cls: 'rk-step-card--3' },
];

export function HomePage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'rooms', { page: 1, limit: 100 }],
    queryFn: () => listPublicRooms({ page: 1, limit: 100 }),
  });

  const rooms = data?.items ?? [];
  const availableCount = rooms.filter((r) => r.status === ROOM_STATUS.AVAILABLE).length;

  const pricedRooms = rooms.filter(
    (r) => typeof r.monthlyPrice === 'number' && r.monthlyPrice > 0
  );
  const lowestMonthly = pricedRooms
    .map((r) => r.monthlyPrice)
    .sort((a, b) => a - b)[0];

  const discount12 =
    pricedRooms
      .flatMap((r) => r.discounts || [])
      .find((d) => d.durationMonths === 12)?.discountPercent ?? 0;

  const startingMonthly = lowestMonthly
    ? discount12 > 0
      ? calculateEffectiveMonthlyPrice(lowestMonthly, 12, discount12)
      : lowestMonthly
    : null;

  const ctaLabel = isLoading
    ? 'Memeriksa kamar kosong...'
    : availableCount > 0
      ? `Lihat ${availableCount} kamar kosong`
      : 'Lihat semua kamar';

  return (
    <>
      <div className="rk-top-bar rk-top-bar--mobile-only">
        <span className="rk-brand-title">e·kos</span>
        <span className="rk-brand-kos">{KOS_PROFILE.name}</span>
      </div>

      <section className="rk-home-hero" aria-label="Ringkasan E-Kos">
        <h1 className="rk-h1 rk-home-title" style={{ textAlign: 'center', paddingTop: 8 }}>
          Tiga jendela,
          <br />
          satu rumah.
        </h1>

        <div className="rk-g3 rk-home-photos">
          <ArchImage
            src="/images/beranda-kamar.png"
            alt="Suasana kamar kos"
            fallbackLabel="Foto kamar"
            height={170}
          />
          <ArchImage
            src="/images/beranda-depan.png"
            alt="Tampak depan kos"
            fallbackLabel="Foto depan kos"
            height={250}
          />
          <ArchImage
            src="/images/beranda-dapur.png"
            alt="Area dapur bersama"
            fallbackLabel="Foto dapur"
            height={200}
          />
        </div>

        <div className="rk-home-cta">
          <Button variant="primary" size="cta" block to={ROUTES.ROOMS}>
            {ctaLabel}
          </Button>
        </div>

        <div className="rk-home-price">
          {isLoading ? (
            <Skeleton rows={2} mediaHeight={0} />
          ) : isError ? (
            <ErrorState
              message={extractApiError(error).message}
              onRetry={() => refetch()}
            />
          ) : !startingMonthly ? (
            <EmptyState
              title="Harga kamar belum tersedia"
              description="Kamar belum memiliki tarif aktif dari pengelola."
              actionLabel="Lihat kamar"
              actionTo={ROUTES.ROOMS}
            />
          ) : (
            <Card
              variant="dark"
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div className="stack-xs" style={{ minWidth: 0 }}>
                <p>Mulai dari</p>
                <p
                  className="rk-h1 tabular"
                  style={{
                    fontSize: 'clamp(1.6rem, 7.2vw, 2.15rem)',
                    color: 'var(--color-on-primary)',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {formatIDR(startingMonthly)}
                </p>
                <p>{discount12 > 0 ? 'per bulan, sewa 12 bulan' : 'per bulan'}</p>
              </div>
              {discount12 > 0 && (
                <strong
                  className="rk-h2"
                  style={{ color: 'var(--color-on-primary)', flexShrink: 0 }}
                >
                  −{discount12}%
                </strong>
              )}
            </Card>
          )}
        </div>
      </section>

      <h2 className="rk-h2">Sebelum dapat kunci</h2>

      <div className="rk-steps-stack">
        {STEPS.map((step) => (
          <div key={step.num} className={`rk-step-card ${step.cls}`}>
            <span className="rk-h2" style={{ flexShrink: 0 }}>
              {step.num}
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <h3 className="rk-h2">{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
