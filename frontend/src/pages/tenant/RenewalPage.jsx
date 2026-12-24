import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyLeases } from '@/features/leases/leases.api';
import { getLatestHouseRule, getPublicRoom } from '@/features/rooms/rooms.api';
import { submitRenewalPayment } from '@/features/payments/payments.api';
import { PAYMENT_METHOD, RENTAL_DURATIONS } from '@/constants/enums';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { addCalendarMonths, formatDateWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FileUpload } from '@/components/ui/FileUpload';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/routes/routePaths';

export function RenewalPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [duration, setDuration] = useState(1);
  const [ruleAgreed, setRuleAgreed] = useState(false);
  const [method, setMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [error, setError] = useState(null);

  const leasesQuery = useQuery({
    queryKey: ['leases', 'me'],
    queryFn: getMyLeases,
  });

  const activeLease = leasesQuery.data?.active || null;

  const roomQuery = useQuery({
    queryKey: ['public', 'rooms', activeLease?.roomId],
    queryFn: () => getPublicRoom(activeLease.roomId),
    enabled: Boolean(activeLease?.roomId),
  });

  const ruleQuery = useQuery({
    queryKey: ['public', 'house-rules', 'latest'],
    queryFn: getLatestHouseRule,
  });

  const renewalMutation = useMutation({
    mutationFn: submitRenewalPayment,
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['leases', 'me'] }),
      ]);
      navigate(`/portal/payments/${created.id}/receipt`, { replace: true });
    },
    onError: (err) => setError(extractApiError(err).message),
  });

  if (leasesQuery.isLoading || roomQuery.isLoading || ruleQuery.isLoading) {
    return <Skeleton rows={3} mediaHeight={120} />;
  }

  if (leasesQuery.isError) {
    return (
      <ErrorState
        title="Data sewa gagal dimuat"
        message={extractApiError(leasesQuery.error).message}
        onRetry={() => leasesQuery.refetch()}
      />
    );
  }

  if (roomQuery.isError) {
    return (
      <ErrorState
        title="Detail kamar gagal dimuat"
        message={extractApiError(roomQuery.error).message}
        onRetry={() => roomQuery.refetch()}
      />
    );
  }

  if (ruleQuery.isError) {
    return (
      <ErrorState
        title="Peraturan kos gagal dimuat"
        message={extractApiError(ruleQuery.error).message}
        onRetry={() => ruleQuery.refetch()}
      />
    );
  }

  if (!activeLease) {
    return (
      <EmptyState
        title="Tidak ada sewa aktif"
        description="Anda tidak memiliki sewa aktif untuk diperpanjang."
        actionLabel="Kembali ke Masa Sewa"
        actionTo={ROUTES.PORTAL_LEASE}
      />
    );
  }

  const room = roomQuery.data;
  const houseRule = ruleQuery.data;
  const discountMap = Object.fromEntries(
    (room?.discounts || []).map((d) => [d.durationMonths, d.discountPercent])
  );
  const pricing = calculateTotalRent(
    room?.monthlyPrice || 0,
    duration,
    discountMap[duration] || 0
  );
  const estimatedNewEndDate = addCalendarMonths(activeLease.endDate, duration);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    if (!ruleAgreed) {
      setError('Anda wajib mencentang persetujuan Peraturan Kos sebelum memperpanjang sewa.');
      return;
    }
    if (!proofFile) {
      setError('Bukti pembayaran simulasi wajib dilampirkan.');
      return;
    }
    renewalMutation.mutate({
      durationMonths: duration,
      ruleAcknowledged: true,
      paymentMethod: method,
      proofFile,
    });
  };

  return (
    <form className="stack-lg" onSubmit={handleSubmit}>
      <div className="stack-xs">
        <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
          Perpanjangan Sewa · Kamar {activeLease.room?.roomNumber}
        </h1>
        <p className="text-muted">
          Tanggal akhir saat ini: <strong>{formatDateWIB(activeLease.endDate)}</strong> · Tarif mengikuti harga dan diskon yang berlaku saat ini.
        </p>
      </div>

      <SimulationBanner />
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="grid-split">
        <Card style={{ gap: 14 }}>
          <div className="stack-xs">
            <span className="field-label">Durasi Perpanjangan</span>
            <div className="segmented segmented-3" role="group" aria-label="Pilih durasi perpanjangan">
              {RENTAL_DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={duration === m}
                  onClick={() => setDuration(m)}
                  className={`segmented-btn ${duration === m ? 'active' : ''}`}
                >
                  <div>{m} Bulan</div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                    {discountMap[m] ? `Diskon ${discountMap[m]}%` : 'Normal'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="stack-xs">
            <div className="row-between">
              <strong style={{ fontSize: '0.88rem' }}>
                Peraturan Kos (Versi {houseRule?.version ?? 1})
              </strong>
              <span className="badge badge-info">Wajib</span>
            </div>
            <div
              className="card-subtle"
              style={{ maxHeight: 150, overflowY: 'auto', fontSize: '0.82rem', whiteSpace: 'pre-line' }}
            >
              {houseRule?.content || 'Teks peraturan belum tersedia.'}
            </div>
            <label
              className="row"
              style={{ cursor: 'pointer', fontSize: '0.85rem', minHeight: 44, flexWrap: 'nowrap' }}
            >
              <input
                type="checkbox"
                checked={ruleAgreed}
                onChange={(e) => setRuleAgreed(e.target.checked)}
                style={{ width: 20, height: 20, flexShrink: 0, accentColor: 'var(--color-primary)' }}
              />
              <span>Saya telah membaca dan menyetujui Peraturan Kos versi {houseRule?.version ?? 1}.</span>
            </label>
          </div>

          <label className="field">
            <span className="field-label">Metode Pembayaran Simulasi</span>
            <select className="select" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
              <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
            </select>
          </label>

          <FileUpload
            label="Unggah Bukti Bayar Perpanjangan"
            file={proofFile}
            onChange={setProofFile}
            allowPdf
          />
        </Card>

        <Card style={{ gap: 14 }}>
          <h2 className="rk-h2">Rincian Perpanjangan</h2>
          <div className="stack-xs" style={{ fontSize: '0.88rem' }}>
            <div className="row-between">
              <span className="text-muted">Estimasi Tanggal Akhir Baru</span>
              <strong>{estimatedNewEndDate ? `${formatDateWIB(estimatedNewEndDate)} WIB` : '-'}</strong>
            </div>
            <div className="row-between">
              <span className="text-muted">Subtotal ({duration} bln)</span>
              <span className="tabular">{formatIDR(pricing.subtotal)}</span>
            </div>
            <div className="row-between text-secondary">
              <span>Diskon ({pricing.discountPercent}%)</span>
              <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
            </div>
            <hr className="divider-dashed" />
            <div className="row-between" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
              <span>Total Perpanjangan</span>
              <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
            </div>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="cta"
            block
            disabled={!ruleAgreed}
            loading={renewalMutation.isPending}
          >
            {renewalMutation.isPending ? 'Mengirim...' : 'Kirim Pembayaran Perpanjangan'}
          </Button>
        </Card>
      </div>
    </form>
  );
}
