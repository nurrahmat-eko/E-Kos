import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMyLeases } from '@/features/leases/leases.api';
import { getLatestHouseRule, getPublicRoom } from '@/features/rooms/rooms.api';
import { submitRenewalPayment } from '@/features/payments/payments.api';
import { PAYMENT_METHOD, RENTAL_DURATIONS } from '@/constants/enums';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { addCalendarMonths, formatDateWIB, getLeaseProgressPercent } from '@/utils/date.util';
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
  const [duration, setDuration] = useState(6);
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
        actionLabel="Kembali ke Sewa"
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
  const progressPercent = getLeaseProgressPercent(activeLease.startDate, activeLease.endDate);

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
    <form className="rk-stack" onSubmit={handleSubmit}>
      <Card className="rk-card--panel">
        <div className="rk-row">
          <h2 className="rk-h2">Kamar {activeLease.room?.roomNumber}</h2>
          <span className="rk-pill rk-pill--success">Aktif</span>
        </div>
        <p className="text-muted">
          {formatDateWIB(activeLease.startDate)} – {formatDateWIB(activeLease.endDate)} ·{' '}
          {activeLease.accumulatedMonths} bulan
        </p>
        <div className="rk-progress">
          <div className="rk-progress-bar" style={{ width: `${progressPercent}%` }} />
        </div>
      </Card>

      <h2 className="rk-h2">Perpanjang</h2>
      <div className="rk-tab-grid-3" role="group" aria-label="Pilih durasi perpanjangan">
        {RENTAL_DURATIONS.map((m) => (
          <Button
            key={m}
            type="button"
            variant={duration === m ? 'selected' : 'secondary'}
            aria-pressed={duration === m}
            block
            onClick={() => setDuration(m)}
          >
            {m} bln
          </Button>
        ))}
      </div>

      {error && (
        <div className="rk-notice rk-notice--danger" role="alert">
          {error}
        </div>
      )}

      <Card className="rk-card--panel" style={{ gap: 12 }}>
        <div className="rk-stack-xs">
          <div className="rk-row">
            <span>
              {formatIDR(room?.monthlyPrice || 0)} × {duration}
            </span>
            <span className="tabular">{formatIDR(pricing.subtotal)}</span>
          </div>
          {pricing.discountPercent > 0 && (
            <div className="rk-row text-secondary">
              <span>Diskon {pricing.discountPercent}%</span>
              <span className="tabular">−{formatIDR(pricing.discountAmount)}</span>
            </div>
          )}
          <div className="rk-row" style={{ fontSize: '0.8125rem' }}>
            <span className="text-muted">Berakhir baru (estimasi)</span>
            <strong>{estimatedNewEndDate ? `${formatDateWIB(estimatedNewEndDate)} WIB` : '-'}</strong>
          </div>
          <hr className="rk-divider-dashed" />
          <div className="rk-row">
            <strong>Total</strong>
            <h2 className="rk-h2 tabular">{formatIDR(pricing.total)}</h2>
          </div>
        </div>

        <label className="rk-field">
          <span className="rk-field-label">Metode</span>
          <select
            className="rk-select"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer bank</option>
            <option value={PAYMENT_METHOD.EWALLET}>E-wallet</option>
          </select>
        </label>

        <FileUpload label="Bukti bayar" file={proofFile} onChange={setProofFile} allowPdf />

        <div className="rk-stack-xs">
          <div className="rk-row">
            <span className="rk-field-label">Peraturan Kos (Versi {houseRule?.version ?? 1})</span>
            <span className="rk-pill">Wajib</span>
          </div>
          <div
            className="rk-subcard"
            style={{ maxHeight: 130, overflowY: 'auto', fontSize: '0.8125rem', whiteSpace: 'pre-line' }}
          >
            {houseRule?.content || 'Teks peraturan belum tersedia.'}
          </div>
          <label className="rk-checkbox-row">
            <input
              type="checkbox"
              checked={ruleAgreed}
              onChange={(e) => setRuleAgreed(e.target.checked)}
            />
            <span>
              Saya telah membaca dan menyetujui Peraturan Kos versi {houseRule?.version ?? 1}.
            </span>
          </label>
        </div>

        <Button
          type="submit"
          variant="primary"
          block
          disabled={!ruleAgreed}
          loading={renewalMutation.isPending}
        >
          {renewalMutation.isPending ? 'Mengirim...' : 'Kirim perpanjangan'}
        </Button>
      </Card>

      <SimulationBanner compact />
    </form>
  );
}
