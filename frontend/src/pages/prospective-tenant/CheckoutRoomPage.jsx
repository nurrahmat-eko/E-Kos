import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLatestHouseRule, getPublicRoom } from '@/features/rooms/rooms.api';
import { submitInitialRentPayment } from '@/features/payments/payments.api';
import { PAYMENT_METHOD, RENTAL_DURATIONS } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { calculateTotalRent, formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FileUpload } from '@/components/ui/FileUpload';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function CheckoutRoomPage() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { refreshSession } = useAuth();

  const initialDuration = Number(searchParams.get('duration')) || 6;
  const [duration, setDuration] = useState(
    RENTAL_DURATIONS.includes(initialDuration) ? initialDuration : 6
  );
  const [ruleAgreed, setRuleAgreed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHOD.TRANSFER_BANK);
  const [proofFile, setProofFile] = useState(null);
  const [errorInfo, setErrorInfo] = useState(null);

  const roomQuery = useQuery({
    queryKey: ['public', 'rooms', roomId],
    queryFn: () => getPublicRoom(roomId),
    enabled: Boolean(roomId),
  });

  const ruleQuery = useQuery({
    queryKey: ['public', 'house-rules', 'latest'],
    queryFn: getLatestHouseRule,
  });

  const submitMutation = useMutation({
    mutationFn: submitInitialRentPayment,
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
        refreshSession(),
      ]);
      navigate(`/portal/payments/${created.id}/receipt`, { replace: true });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      setErrorInfo(apiErr);
      if (apiErr.code === 'ROOM_UNAVAILABLE') {
        queryClient.invalidateQueries({ queryKey: ['public', 'rooms'] });
      }
    },
  });

  if (roomQuery.isLoading || ruleQuery.isLoading) {
    return <Skeleton rows={3} mediaHeight={120} />;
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

  const room = roomQuery.data;
  const houseRule = ruleQuery.data;

  if (!room) {
    return (
      <ErrorState
        title="Kamar tidak ditemukan"
        message="Periksa kembali pilihan kamar Anda di rak kunci."
        roomUnavailable
      />
    );
  }

  const discountMap = Object.fromEntries(
    (room.discounts || []).map((d) => [d.durationMonths, d.discountPercent])
  );
  const pricing = calculateTotalRent(
    room.monthlyPrice || 0,
    duration,
    discountMap[duration] || 0
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorInfo(null);
    if (!ruleAgreed) {
      setErrorInfo({ message: 'Anda wajib menyetujui Peraturan Kos terlebih dahulu.' });
      return;
    }
    if (!proofFile) {
      setErrorInfo({
        message: 'Bukti pembayaran simulasi wajib diunggah (JPG/PNG/PDF, maks. 5 MB).',
      });
      return;
    }
    submitMutation.mutate({
      roomId: room.id,
      durationMonths: duration,
      ruleAcknowledged: true,
      paymentMethod,
      proofFile,
    });
  };

  return (
    <form className="rk-stack" onSubmit={handleSubmit}>
      <Card className="rk-card--panel">
        <div className="rk-row">
          <h2 className="rk-h2">Kamar {room.roomNumber}</h2>
          <span className="rk-pill">{room.roomType?.name || 'Kamar'}</span>
        </div>
        <p className="text-muted">
          {formatIDR(room.monthlyPrice || 0)} / bulan · dikunci selama proses verifikasi.
        </p>
      </Card>

      {errorInfo?.code === 'ROOM_UNAVAILABLE' ? (
        <ErrorState roomUnavailable message={errorInfo.message} />
      ) : errorInfo ? (
        <div className="rk-notice rk-notice--danger rk-row" role="alert">
          <span>{errorInfo.message}</span>
          {errorInfo.code === 'PENDING_PAYMENT_EXISTS' && (
            <Button variant="secondary" size="sm" to={ROUTES.PORTAL_PAYMENTS}>
              Lihat Transaksi
            </Button>
          )}
        </div>
      ) : null}

      <h2 className="rk-h2">Durasi sewa</h2>
      <div className="rk-tab-grid-3" role="group" aria-label="Pilih periode sewa">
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

      <Card className="rk-card--panel" style={{ gap: 12 }}>
        <div className="rk-stack-xs">
          <div className="rk-row">
            <span>
              {formatIDR(room.monthlyPrice || 0)} × {duration}
            </span>
            <span className="tabular">{formatIDR(pricing.subtotal)}</span>
          </div>
          {pricing.discountPercent > 0 && (
            <div className="rk-row text-secondary">
              <span>Diskon {pricing.discountPercent}%</span>
              <span className="tabular">−{formatIDR(pricing.discountAmount)}</span>
            </div>
          )}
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
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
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
            style={{ maxHeight: 150, overflowY: 'auto', fontSize: '0.8125rem', whiteSpace: 'pre-line' }}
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
          loading={submitMutation.isPending}
        >
          {submitMutation.isPending ? 'Mengirim Pembayaran...' : 'Kirim Pembayaran Simulasi'}
        </Button>
      </Card>

      <SimulationBanner compact />
    </form>
  );
}
