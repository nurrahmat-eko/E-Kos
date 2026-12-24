import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
      setErrorInfo({ message: 'Bukti pembayaran simulasi wajib diunggah (JPG/PNG/PDF, maks. 5 MB).' });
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
    <form className="stack-lg" onSubmit={handleSubmit}>
      <div className="stack-xs">
        <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
          Checkout Sewa · Kamar {room.roomNumber}
        </h1>
        <p className="text-muted">{room.roomType?.name}</p>
      </div>

      <SimulationBanner />

      {errorInfo?.code === 'ROOM_UNAVAILABLE' ? (
        <ErrorState roomUnavailable message={errorInfo.message} />
      ) : errorInfo ? (
        <div className="alert alert-danger row-between" role="alert">
          <span>{errorInfo.message}</span>
          {errorInfo.code === 'PENDING_PAYMENT_EXISTS' && (
            <Link to={ROUTES.PORTAL_PAYMENTS} className="btn btn-sm btn-outline">
              Lihat Transaksi
            </Link>
          )}
        </div>
      ) : null}

      <div className="grid-split">
        <div className="stack-md">
          <Card style={{ gap: 10 }}>
            <strong>1. Pilih Periode Sewa</strong>
            <div className="segmented segmented-3" role="group" aria-label="Pilih periode sewa">
              {RENTAL_DURATIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={duration === m}
                  onClick={() => setDuration(m)}
                  className={`segmented-btn ${duration === m ? 'active' : ''}`}
                >
                  <div>{m} Bln</div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 500 }}>
                    {discountMap[m] ? `Diskon ${discountMap[m]}%` : 'Normal'}
                  </div>
                </button>
              ))}
            </div>
          </Card>

          <Card style={{ gap: 10 }}>
            <div className="row-between">
              <strong>2. Persetujuan Peraturan Kos (Versi {houseRule?.version ?? 1})</strong>
              <span className="badge badge-info">Wajib</span>
            </div>
            <div
              className="card-subtle"
              style={{ maxHeight: 160, overflowY: 'auto', fontSize: '0.82rem', whiteSpace: 'pre-line' }}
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
          </Card>

          <Card style={{ gap: 10 }}>
            <strong>3. Metode Simulasi & Bukti Pembayaran</strong>
            <label className="field">
              <span className="field-label">Metode Pembayaran Simulasi</span>
              <select
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value={PAYMENT_METHOD.TRANSFER_BANK}>Transfer Bank (Simulasi)</option>
                <option value={PAYMENT_METHOD.EWALLET}>Dompet Digital (Simulasi)</option>
              </select>
            </label>
            <FileUpload
              label="Unggah Bukti Pembayaran Simulasi"
              file={proofFile}
              onChange={setProofFile}
              allowPdf
            />
          </Card>
        </div>

        <Card style={{ gap: 14 }}>
          <h2 className="rk-h2">Ringkasan Pembayaran</h2>
          <div className="stack-xs" style={{ fontSize: '0.88rem' }}>
            <div className="row-between">
              <span className="text-muted">Harga bulanan × {duration} bln</span>
              <span className="tabular">{formatIDR(pricing.subtotal)}</span>
            </div>
            <div className="row-between text-secondary">
              <span>Diskon ({pricing.discountPercent}%)</span>
              <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
            </div>
            <hr className="divider-dashed" />
            <div className="row-between" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
              <span>Total Tagihan</span>
              <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
            </div>
          </div>

          <p className="text-muted" style={{ fontSize: '0.8rem' }}>
            Saat dikirim, kamar otomatis menjadi <strong>Terkunci</strong> hingga pengelola memverifikasi atau Anda membatalkannya secara mandiri.
          </p>

          <Button
            type="submit"
            variant="primary"
            size="cta"
            block
            disabled={!ruleAgreed}
            loading={submitMutation.isPending}
          >
            {submitMutation.isPending
              ? 'Mengirim Pembayaran...'
              : ruleAgreed
                ? 'Kirim Pembayaran Simulasi'
                : 'Centang Peraturan Kos Dulu'}
          </Button>
        </Card>
      </div>
    </form>
  );
}
