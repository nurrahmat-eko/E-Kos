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
import { FileUpload } from '@/components/ui/FileUpload';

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
    return <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>Menyiapkan halaman checkout...</div>;
  }

  const room = roomQuery.data;
  const houseRule = ruleQuery.data;

  if (!room) {
    return (
      <div className="alert alert-danger row-between">
        <span>Kamar tidak ditemukan.</span>
        <Link to={ROUTES.ROOMS} className="btn btn-sm btn-outline">Kembali ke Katalog</Link>
      </div>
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
      setErrorInfo({ message: 'Anda wajib menyetujui Peraturan Kos terlebih dahulu (BR-15).' });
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
        <h1 style={{ fontSize: '1.55rem' }}>Checkout Sewa Langsung · Kamar {room.roomNumber}</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>{room.roomType?.name}</p>
      </div>

      <SimulationBanner />

      {errorInfo && (
        <div className="alert alert-danger row-between">
          <span>{errorInfo.message}</span>
          {errorInfo.code === 'ROOM_UNAVAILABLE' && (
            <Link to={ROUTES.ROOMS} className="btn btn-sm btn-outline">Pilih Kamar Lain</Link>
          )}
          {errorInfo.code === 'PENDING_PAYMENT_EXISTS' && (
            <Link to={ROUTES.PORTAL_PAYMENTS} className="btn btn-sm btn-outline">Lihat Transaksi</Link>
          )}
        </div>
      )}

      <div className="grid-split">
        <div className="stack-md">
          <div className="card stack-sm">
            <strong style={{ fontSize: '0.92rem' }}>1. Pilih Periode Sewa</strong>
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

          <div className="card stack-sm">
            <div className="row-between">
              <strong style={{ fontSize: '0.92rem' }}>
                2. Persetujuan Peraturan Kos (Versi v{houseRule?.version ?? 1})
              </strong>
              <span className="badge badge-info">Wajib (BR-15)</span>
            </div>
            <div className="card-subtle" style={{ maxHeight: 160, overflowY: 'auto', fontSize: '0.8rem', whiteSpace: 'pre-line' }}>
              {houseRule?.content || 'Memuat peraturan kos...'}
            </div>
            <label className="row" style={{ cursor: 'pointer', fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={ruleAgreed}
                onChange={(e) => setRuleAgreed(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: 'var(--color-primary)' }}
              />
              <span>Saya telah membaca dan menyetujui Peraturan Kos versi v{houseRule?.version ?? 1}.</span>
            </label>
          </div>

          <div className="card stack-sm">
            <strong style={{ fontSize: '0.92rem' }}>3. Metode Simulasi & Bukti Pembayaran</strong>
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
          </div>
        </div>

        <div className="card-lg stack-md">
          <h2 style={{ fontSize: '1.15rem' }}>Ringkasan Pembayaran</h2>
          <div className="stack-xs" style={{ fontSize: '0.86rem' }}>
            <div className="row-between">
              <span className="text-muted">Harga bulanan × {duration} bln</span>
              <span className="tabular">{formatIDR(pricing.subtotal)}</span>
            </div>
            <div className="row-between text-secondary">
              <span>Diskon ({pricing.discountPercent}%)</span>
              <span className="tabular">− {formatIDR(pricing.discountAmount)}</span>
            </div>
            <hr className="divider-dashed" />
            <div className="row-between" style={{ fontWeight: 700, fontSize: '1rem' }}>
              <span>Total Tagihan (Terkunci)</span>
              <span className="tabular text-primary">{formatIDR(pricing.total)}</span>
            </div>
          </div>

          <p className="text-muted" style={{ fontSize: '0.78rem' }}>
            Saat dikirim, kamar otomatis menjadi <strong>Terkunci</strong> dalam satu transaksi atomik hingga Admin memverifikasi atau Anda membatalkannya secara mandiri.
          </p>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={!ruleAgreed || submitMutation.isPending}
          >
            {submitMutation.isPending
              ? 'Mengirim Pembayaran...'
              : ruleAgreed
                ? 'Kirim Pembayaran Simulasi'
                : 'Centang Peraturan Kos Terlebih Dahulu'}
          </button>
        </div>
      </div>
    </form>
  );
}
