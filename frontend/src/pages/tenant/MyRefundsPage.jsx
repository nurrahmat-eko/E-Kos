import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createRefund, listMyRefunds } from '@/features/refunds/refunds.api';
import { listMyPayments } from '@/features/payments/payments.api';
import { applyFieldErrors } from '@/features/auth/auth.schema';
import { refundSchema } from '@/features/portal/portal.schema';
import {
  PAYMENT_STATUS,
  PAYMENT_TYPE,
  REFUND_DESTINATION_TYPE,
  REFUND_STATUS,
} from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatIDR } from '@/utils/currency.util';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { SimulationBanner } from '@/components/feedback/SimulationBanner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function getRemainingHours24(timestamp) {
  if (!timestamp) return 0;
  const elapsed = Date.now() - new Date(timestamp).getTime();
  if (elapsed >= TWENTY_FOUR_HOURS_MS) return 0;
  return Math.max(1, Math.ceil((TWENTY_FOUR_HOURS_MS - elapsed) / (60 * 60 * 1000)));
}

export function MyRefundsPage() {
  const queryClient = useQueryClient();
  const { isActiveTenant } = useAuth();
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(refundSchema),
    defaultValues: {
      paymentTransactionId: '',
      reason: '',
      destinationType: REFUND_DESTINATION_TYPE.BANK,
      destinationNumber: '',
      destinationAccountName: '',
    },
  });

  const refundsQuery = useQuery({
    queryKey: ['refunds', 'me', { page, limit: 20 }],
    queryFn: () => listMyRefunds({ page, limit: 20 }),
  });

  const paymentsQuery = useQuery({
    queryKey: ['payments', 'me', { status: PAYMENT_STATUS.APPROVED, page: 1, limit: 50 }],
    queryFn: () => listMyPayments({ status: PAYMENT_STATUS.APPROVED, page: 1, limit: 50 }),
    enabled: isActiveTenant,
  });

  const createMutation = useMutation({
    mutationFn: createRefund,
    onSuccess: async () => {
      setShowForm(false);
      reset();
      setServerError(null);
      setSuccessMsg('Pengajuan refund berhasil dikirim dan berstatus Menunggu Tinjauan.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['refunds', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['payments', 'me'] }),
      ]);
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, [
        'paymentTransactionId',
        'reason',
        'destinationType',
        'destinationNumber',
        'destinationAccountName',
      ]);
      if (!mapped) {
        setServerError(apiErr.message);
      }
    },
  });

  const refundablePayments = (paymentsQuery.data?.items ?? []).filter(
    (p) => p.type === PAYMENT_TYPE.INITIAL_RENT || p.type === PAYMENT_TYPE.RENEWAL
  );

  const refunds = refundsQuery.data?.items ?? [];

  const openResubmitFor = (paymentTransactionId) => {
    setServerError(null);
    setSuccessMsg(null);
    setValue('paymentTransactionId', paymentTransactionId, { shouldValidate: true });
    setShowForm(true);
  };

  const onSubmit = (values) => {
    setServerError(null);
    createMutation.mutate(values);
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Pengajuan Refund Sewa
          </h1>
          <p className="text-muted">
            Berlaku maksimal 24 jam sejak pembayaran sewa disetujui; pengajuan ulang maksimal 1 kali dalam 24 jam jika ditolak karena data tujuan tidak valid.
          </p>
        </div>
        {isActiveTenant && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (!showForm && refundablePayments[0]?.id) {
                setValue('paymentTransactionId', refundablePayments[0].id);
              }
              setShowForm((v) => !v);
            }}
          >
            {showForm ? 'Tutup Formulir' : '+ Ajukan Refund'}
          </Button>
        )}
      </div>

      <SimulationBanner />
      {successMsg && (
        <div className="alert alert-success" role="status">
          {successMsg}
        </div>
      )}

      {showForm && isActiveTenant && (
        <Card as="form" noValidate onSubmit={handleSubmit(onSubmit)} style={{ gap: 12 }}>
          <h2 className="rk-h2">Formulir Pengajuan Refund</h2>
          {serverError && (
            <div className="alert alert-danger" role="alert">
              {serverError}
            </div>
          )}

          <label className="field">
            <span className="field-label">Transaksi Sewa yang Disetujui</span>
            <select className="select" {...register('paymentTransactionId')}>
              {refundablePayments.length === 0 ? (
                <option value="">Tidak ada transaksi sewa yang disetujui</option>
              ) : (
                refundablePayments.map((p) => {
                  const hoursLeft = getRemainingHours24(p.decidedAt || p.submittedAt);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.transactionCode} · {formatIDR(p.amount)}
                      {hoursLeft > 0 ? ` (sisa ±${hoursLeft} jam)` : ' (lewat 24 jam)'}
                    </option>
                  );
                })
              )}
            </select>
            {errors.paymentTransactionId && (
              <span className="rk-field-error" role="alert">
                {errors.paymentTransactionId.message}
              </span>
            )}
          </label>

          <label className="field">
            <span className="field-label">Alasan Refund (minimal 10 karakter)</span>
            <textarea
              className={`textarea ${errors.reason ? 'rk-input--invalid' : ''}`}
              rows={3}
              {...register('reason')}
            />
            {errors.reason && (
              <span className="rk-field-error" role="alert">
                {errors.reason.message}
              </span>
            )}
          </label>

          <div className="grid-2">
            <label className="field">
              <span className="field-label">Metode Tujuan</span>
              <select className="select" {...register('destinationType')}>
                <option value={REFUND_DESTINATION_TYPE.BANK}>Transfer Bank</option>
                <option value={REFUND_DESTINATION_TYPE.EWALLET}>Dompet Digital (E-Wallet)</option>
              </select>
            </label>
            <Input
              compact
              label="Nomor Rekening / E-Wallet (6–30 digit)"
              placeholder="Contoh: 8820194821"
              error={errors.destinationNumber?.message}
              {...register('destinationNumber')}
            />
          </div>

          <Input
            compact
            label="Nama Pemilik Rekening"
            error={errors.destinationAccountName?.message}
            {...register('destinationAccountName')}
          />

          <Button
            type="submit"
            variant="primary"
            size="cta"
            block
            loading={createMutation.isPending}
          >
            {createMutation.isPending ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Refund'}
          </Button>
        </Card>
      )}

      {refundsQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : refundsQuery.isError ? (
        <ErrorState
          message={extractApiError(refundsQuery.error).message}
          onRetry={() => refundsQuery.refetch()}
        />
      ) : refunds.length === 0 ? (
        <EmptyState
          title="Belum ada pengajuan refund"
          description="Riwayat pengajuan pengembalian dana sewa akan ditampilkan di sini."
        />
      ) : (
        <div className="stack-sm">
          {refunds.map((ref) => {
            const hasSecondAttempt = refunds.some(
              (other) =>
                other.paymentTransactionId === ref.paymentTransactionId &&
                other.attemptNumber >= 2
            );
            const retryHours =
              ref.attemptNumber === 1 &&
              ref.status === REFUND_STATUS.REJECTED &&
              !hasSecondAttempt
                ? getRemainingHours24(ref.decidedAt)
                : 0;

            return (
              <Card key={ref.id} style={{ gap: 10 }}>
                <div className="row-between">
                  <div className="stack-xs">
                    <strong>
                      {ref.transactionCode || ref.paymentTransactionId} · Percobaan ke-{ref.attemptNumber}
                    </strong>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                      Diajukan: {formatDateTimeWIB(ref.submittedAt)}
                    </span>
                  </div>
                  <StatusBadge status={ref.status} />
                </div>

                <p className="text-muted" style={{ fontSize: '0.86rem' }}>{ref.reason}</p>

                {ref.decisionReason && (
                  <div className="alert alert-warning" style={{ padding: '0.55rem 0.85rem' }}>
                    Catatan Keputusan Pengelola: <strong>{ref.decisionReason}</strong>
                  </div>
                )}

                <div className="row-between" style={{ fontSize: '0.84rem' }}>
                  <span>
                    Tujuan: <strong>{ref.destinationType}</strong> ·{' '}
                    <span className="font-mono">{ref.destinationNumber}</span> ({ref.destinationAccountName})
                  </span>
                  <strong className="tabular text-primary">{formatIDR(ref.amount)}</strong>
                </div>

                {isActiveTenant && retryHours > 0 && (
                  <div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openResubmitFor(ref.paymentTransactionId)}
                    >
                      Ajukan Ulang Refund (1x · sisa ±{retryHours} jam)
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination meta={refundsQuery.data?.meta} onPageChange={setPage} />
    </div>
  );
}
