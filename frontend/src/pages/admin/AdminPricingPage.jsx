import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listAdminRoomTypes,
  listPublicRooms,
  setDiscounts,
  setRoomTypePricing,
} from '@/features/rooms/rooms.api';
import { ROUTES } from '@/routes/routePaths';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminPricingPage() {
  const queryClient = useQueryClient();
  const [priceInputs, setPriceInputs] = useState({});
  const [disc6, setDisc6] = useState(0);
  const [disc12, setDisc12] = useState(0);
  const [feedback, setFeedback] = useState(null);

  const typesQuery = useQuery({
    queryKey: ['admin', 'room-types'],
    queryFn: () => listAdminRoomTypes({ page: 1, limit: 100 }),
  });

  const sampleRoomQuery = useQuery({
    queryKey: ['public', 'rooms', { page: 1, limit: 1 }],
    queryFn: () => listPublicRooms({ page: 1, limit: 1 }),
  });

  useEffect(() => {
    const items = typesQuery.data?.items || [];
    if (items.length > 0) {
      setPriceInputs((prev) => {
        const next = { ...prev };
        items.forEach((t) => {
          if (next[t.id] === undefined) {
            next[t.id] = t.rentalPrice?.monthlyPrice ?? '';
          }
        });
        return next;
      });
    }
  }, [typesQuery.data]);

  useEffect(() => {
    const discounts = sampleRoomQuery.data?.items?.[0]?.discounts || [];
    const d6 = discounts.find((d) => d.durationMonths === 6);
    const d12 = discounts.find((d) => d.durationMonths === 12);
    if (d6) setDisc6(d6.discountPercent);
    if (d12) setDisc12(d12.discountPercent);
  }, [sampleRoomQuery.data]);

  const priceMutation = useMutation({
    mutationFn: ({ roomTypeId, monthlyPrice }) => setRoomTypePricing(roomTypeId, monthlyPrice),
    onSuccess: async () => {
      setFeedback({ type: 'success', text: 'Harga bulanan tipe kamar berhasil disimpan.' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'room-types'] }),
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
      ]);
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const discountMutation = useMutation({
    mutationFn: () =>
      setDiscounts([
        { durationMonths: 6, discountPercent: Number(disc6) },
        { durationMonths: 12, discountPercent: Number(disc12) },
      ]),
    onSuccess: async () => {
      setFeedback({ type: 'success', text: 'Persentase diskon 6 & 12 bulan berhasil diperbarui.' });
      await queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] });
    },
    onError: (err) => setFeedback({ type: 'danger', text: extractApiError(err).message }),
  });

  const roomTypes = typesQuery.data?.items ?? [];

  if (typesQuery.isLoading) {
    return <Skeleton rows={3} mediaHeight={80} />;
  }

  if (typesQuery.isError) {
    return (
      <ErrorState
        message={extractApiError(typesQuery.error).message}
        onRetry={() => typesQuery.refetch()}
      />
    );
  }

  return (
    <div className="rk-stack">
      <div className="rk-grid-2">
        <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_ROOMS}>
          Kelola Kamar
        </Button>
        <Button variant="selected" size="sm" block to={ROUTES.ADMIN_PRICING}>
          Harga & Diskon
        </Button>
      </div>

      {feedback && (
        <div className={`rk-notice rk-notice--${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      <Card className="rk-card--panel" style={{ gap: 12 }}>
        <h2 className="rk-h2">Harga & diskon</h2>
        <p className="text-muted">
          Nominal disimpan dalam Rupiah penuh. Perubahan berlaku untuk transaksi baru.
        </p>

        {roomTypes.length === 0 ? (
          <p className="text-muted">Belum ada tipe kamar.</p>
        ) : (
          <div className="rk-stack-sm">
            {roomTypes.map((t) => (
              <div key={t.id} className="rk-subcard rk-stack-xs">
                <label className="rk-field">
                  <span className="rk-field-label">{t.name} / bulan</span>
                  <input
                    type="number"
                    min={1}
                    step={50000}
                    className="rk-control tabular"
                    value={priceInputs[t.id] ?? ''}
                    onChange={(e) =>
                      setPriceInputs((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                  />
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  block
                  disabled={priceMutation.isPending || !priceInputs[t.id]}
                  onClick={() =>
                    priceMutation.mutate({
                      roomTypeId: t.id,
                      monthlyPrice: Number(priceInputs[t.id]),
                    })
                  }
                >
                  Simpan harga {t.name}
                </Button>
              </div>
            ))}
          </div>
        )}

        <hr className="rk-divider-dashed" />

        <div className="rk-grid-2">
          <label className="rk-field">
            <span className="rk-field-label">6 bln (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="rk-control tabular"
              value={disc6}
              onChange={(e) => setDisc6(e.target.value)}
            />
          </label>
          <label className="rk-field">
            <span className="rk-field-label">12 bln (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="rk-control tabular"
              value={disc12}
              onChange={(e) => setDisc12(e.target.value)}
            />
          </label>
        </div>
        <Button
          variant="primary"
          block
          loading={discountMutation.isPending}
          onClick={() => discountMutation.mutate()}
        >
          {discountMutation.isPending ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </Card>

      {roomTypes.length > 0 && (
        <section className="rk-stack-sm" aria-label="Simulasi harga per tipe">
          <h2 className="rk-h2">Simulasi tarif</h2>
          <div className="rk-grid-auto">
            {roomTypes.map((t) => {
              const mp = Number(priceInputs[t.id] || t.rentalPrice?.monthlyPrice || 0);
              return (
                <Card key={t.id} className="rk-card--panel">
                  <strong>{t.name}</strong>
                  <div className="rk-row">
                    <span className="text-muted">1 bulan</span>
                    <span className="tabular">{mp ? formatIDR(calculateTotalRent(mp, 1, 0).total) : '-'}</span>
                  </div>
                  <div className="rk-row">
                    <span className="text-muted">6 bulan (−{disc6}%)</span>
                    <span className="tabular">{mp ? formatIDR(calculateTotalRent(mp, 6, disc6).total) : '-'}</span>
                  </div>
                  <div className="rk-row">
                    <span className="text-muted">12 bulan (−{disc12}%)</span>
                    <strong className="tabular text-primary">
                      {mp ? formatIDR(calculateTotalRent(mp, 12, disc12).total) : '-'}
                    </strong>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
