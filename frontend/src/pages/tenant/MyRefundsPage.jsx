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

  const fillRetryFor = (paymentTransactionId) => {
    setServerError(null);
    setSuccessMsg(null);
    setValue('paymentTransactionId', paymentTransactionId, { shouldValidate: true });
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = (values) => {
    setServerError(null);
    setSuccessMsg(null);
    createMutation.mutate(values);
  };

  return (
    <div className="rk-stack">
      <SimulationBanner compact />

      {successMsg && (
        <div className="rk-notice rk-notice--success" role="status">
          {successMsg}
        </div>
      )}

      {isActiveTenant && (
        <Card
          as="form"
          className="rk-card--panel"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          style={{ gap: 12 }}
        >
          <p className="text-muted">
            Ajukan pengembalian dana sesuai ketentuan (maksimal 24 jam sejak pembayaran sewa
            disetujui; pengajuan ulang maksimal 1 kali jika data tujuan perlu diperbaiki).
          </p>

          {serverError && (
            <div className="rk-notice rk-notice--danger" role="alert">
              {serverError}
            </div>
          )}

          <label className="rk-field">
            <span className="rk-field-label">Transaksi sewa</span>
            <select className="rk-select" {...register('paymentTransactionId')}>
              <option value="">Pilih transaksi sewa yang disetujui</option>
              {refundablePayments.map((p) => {
                const hoursLeft = getRemainingHours24(p.decidedAt || p.submittedAt);
                return (
                  <option key={p.id} value={p.id}>
                    {p.transactionCode} · {formatIDR(p.amount)}
                    {hoursLeft > 0 ? ` (sisa ±${hoursLeft} jam)` : ' (lewat 24 jam)'}
                  </option>
                );
              })}
            </select>
            {errors.paymentTransactionId && (
              <span className="rk-field-error" role="alert">
                {errors.paymentTransactionId.message}
              </span>
            )}
          </label>

          <label className="rk-field">
            <span className="rk-field-label">Metode tujuan</span>
            <select className="rk-select" {...register('destinationType')}>
              <option value={REFUND_DESTINATION_TYPE.BANK}>Transfer bank</option>
              <option value={REFUND_DESTINATION_TYPE.EWALLET}>E-wallet</option>
            </select>
          </label>

          <Input
            compact
            label="Nomor tujuan"
            placeholder="Contoh: 8820194821"
            error={errors.destinationNumber?.message}
            {...register('destinationNumber')}
          />

          <Input
            compact
            label="Nama pemilik rekening"
            error={errors.destinationAccountName?.message}
            {...register('destinationAccountName')}
          />

          <label className="rk-field">
            <span className="rk-field-label">Alasan</span>
            <textarea
              className={`rk-textarea ${errors.reason ? 'rk-control--invalid' : ''}`}
              rows={2}
              placeholder="Minimal 10 karakter"
              {...register('reason')}
            />
            {errors.reason && (
              <span className="rk-field-error" role="alert">
                {errors.reason.message}
              </span>
            )}
          </label>

          <Button type="submit" variant="primary" block loading={createMutation.isPending}>
            {createMutation.isPending ? 'Mengirim...' : 'Ajukan refund'}
          </Button>
        </Card>
      )}

      <h2 className="rk-h2">Riwayat refund</h2>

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
        <div className="rk-stack">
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
              <Card key={ref.id} className="rk-card--panel">
                <div className="rk-row">
                  <strong>
                    {ref.transactionCode || 'Refund'} · #{ref.attemptNumber}
                  </strong>
                  <StatusBadge status={ref.status} />
                </div>

                <p className="text-muted">
                  Tujuan {ref.destinationType} · <span className="font-mono">{ref.destinationNumber}</span>{' '}
                  ({ref.destinationAccountName})
                </p>

                <div className="rk-row">
                  <span className="text-muted" style={{ fontSize: '0.8125rem' }}>
                    {formatDateTimeWIB(ref.submittedAt)}
                  </span>
                  <strong className="tabular">{formatIDR(ref.amount)}</strong>
                </div>

                <p className="text-muted" style={{ fontSize: '0.8125rem' }}>
                  {ref.reason}
                </p>

                {ref.decisionReason && (
                  <div className="rk-notice rk-notice--accent" style={{ padding: '10px 12px' }}>
                    <span>
                      Catatan pengelola: <strong>{ref.decisionReason}</strong>
                    </span>
                  </div>
                )}

                {isActiveTenant && retryHours > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    block
                    onClick={() => fillRetryFor(ref.paymentTransactionId)}
                  >
                    Ajukan Ulang Refund (1x · sisa ±{retryHours} jam)
                  </Button>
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
