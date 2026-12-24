import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listAdminRoomTypes,
  listPublicRooms,
  setDiscounts,
  setRoomTypePricing,
} from '@/features/rooms/rooms.api';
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
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
          Harga Bulanan & Diskon Periode
        </h1>
        <p className="text-muted">
          Nominal disimpan sebagai bilangan bulat Rupiah. Perubahan hanya berlaku untuk transaksi baru dan tercatat di riwayat aktivitas.
        </p>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      <div className="grid-2">
        <Card compact style={{ gap: 12 }}>
          <h2 className="rk-h2" style={{ fontSize: '1.1rem' }}>Harga Bulanan per Tipe</h2>
          {roomTypes.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>Belum ada tipe kamar.</p>
          ) : (
            roomTypes.map((t) => (
              <div key={t.id} className="row" style={{ alignItems: 'end' }}>
                <label className="field" style={{ flex: 1, minWidth: 160 }}>
                  <span className="field-label">{t.name}</span>
                  <input
                    type="number"
                    min={1}
                    step={50000}
                    className="input tabular"
                    value={priceInputs[t.id] ?? ''}
                    onChange={(e) =>
                      setPriceInputs((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                  />
                </label>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={priceMutation.isPending || !priceInputs[t.id]}
                  onClick={() =>
                    priceMutation.mutate({
                      roomTypeId: t.id,
                      monthlyPrice: Number(priceInputs[t.id]),
                    })
                  }
                >
                  Simpan
                </Button>
              </div>
            ))
          )}
        </Card>

        <Card compact style={{ gap: 12 }}>
          <h2 className="rk-h2" style={{ fontSize: '1.1rem' }}>Diskon Sewa Jangka Panjang (%)</h2>
          <label className="field">
            <span className="field-label">Diskon Periode 6 Bulan (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="input tabular"
              value={disc6}
              onChange={(e) => setDisc6(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Diskon Periode 12 Bulan (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="input tabular"
              value={disc12}
              onChange={(e) => setDisc12(e.target.value)}
            />
          </label>
          <Button
            variant="primary"
            block
            loading={discountMutation.isPending}
            onClick={() => discountMutation.mutate()}
          >
            {discountMutation.isPending ? 'Menyimpan...' : 'Simpan Diskon 6 & 12 Bulan'}
          </Button>
        </Card>
      </div>

      {roomTypes.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Tipe Kamar</th>
                <th>1 Bulan</th>
                <th>6 Bulan (−{disc6}%)</th>
                <th>12 Bulan (−{disc12}%)</th>
              </tr>
            </thead>
            <tbody>
              {roomTypes.map((t) => {
                const mp = Number(priceInputs[t.id] || t.rentalPrice?.monthlyPrice || 0);
                return (
                  <tr key={t.id}>
                    <td><strong>{t.name}</strong></td>
                    <td className="tabular">{mp ? formatIDR(calculateTotalRent(mp, 1, 0).total) : '-'}</td>
                    <td className="tabular">{mp ? formatIDR(calculateTotalRent(mp, 6, disc6).total) : '-'}</td>
                    <td className="tabular text-primary" style={{ fontWeight: 700 }}>
                      {mp ? formatIDR(calculateTotalRent(mp, 12, disc12).total) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
