import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getMyIdentity, uploadIdentity } from '@/features/identities/identities.api';
import { applyFieldErrors } from '@/features/auth/auth.schema';
import { identitySchema } from '@/features/portal/portal.schema';
import { IDENTITY_STATUS } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUpload } from '@/components/ui/FileUpload';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/feedback/Skeleton';
import { ErrorState } from '@/components/feedback/ErrorState';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

export function IdentityVerificationPage() {
  const queryClient = useQueryClient();
  const { user, isActiveTenant, refreshSession } = useAuth();
  const [docFile, setDocFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(identitySchema),
    defaultValues: {
      fullName: user?.name || '',
      phoneNumber: '',
      idNumber: '',
    },
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['identity', 'me'],
    queryFn: getMyIdentity,
  });

  const uploadMutation = useMutation({
    mutationFn: uploadIdentity,
    onSuccess: async () => {
      setDocFile(null);
      setFileError(null);
      setFeedback({
        type: 'success',
        text: 'Dokumen identitas berhasil dikirim dan kini berstatus Menunggu Verifikasi.',
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['identity', 'me'] }),
        refreshSession(),
      ]);
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, ['fullName', 'phoneNumber', 'idNumber']);
      if (!mapped) {
        setFeedback({ type: 'danger', text: apiErr.message });
      }
    },
  });

  const status = data?.status || IDENTITY_STATUS.NOT_UPLOADED;
  const current = data?.current || null;
  const history = data?.history || [];

  const canUpload =
    status === IDENTITY_STATUS.NOT_UPLOADED || status === IDENTITY_STATUS.NEEDS_REVISION;

  const onSubmit = (values) => {
    setFeedback(null);
    setFileError(null);
    if (!docFile) {
      setFileError('Berkas dokumen identitas wajib dipilih (JPG, PNG, atau PDF, maks. 5 MB).');
      return;
    }
    uploadMutation.mutate({ ...values, documentFile: docFile });
  };

  if (isLoading) {
    return <Skeleton rows={3} mediaHeight={120} />;
  }

  if (isError) {
    return (
      <ErrorState
        message={extractApiError(error).message}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Verifikasi Identitas
          </h1>
          <p className="text-muted">
            Dokumen identitas disimpan di penyimpanan privat dan hanya dapat diakses oleh Anda serta pengelola.
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="status">
          {feedback.text}
        </div>
      )}

      {status === IDENTITY_STATUS.NEEDS_REVISION && (
        <div className="alert alert-warning">
          <div className="stack-xs">
            <strong>Perlu Perbaikan Dokumen</strong>
            {current?.reason && <div>Alasan: {current.reason}</div>}
            {current?.fixInstruction && <div>Instruksi: {current.fixInstruction}</div>}
            {isActiveTenant && (
              <div>
                Masa sewa aktif Anda tidak terganggu selama proses pembaruan identitas.
              </div>
            )}
          </div>
        </div>
      )}

      {status === IDENTITY_STATUS.REJECTED_FINAL && (
        <div className="alert alert-danger">
          <div className="stack-xs">
            <strong>Identitas Ditolak Final</strong>
            {current?.reason && <div>Alasan: {current.reason}</div>}
            <div>Silakan hubungi pengelola secara langsung.</div>
          </div>
        </div>
      )}

      <div className="grid-split">
        <Card style={{ gap: 14 }}>
          <h2 className="rk-h2">Data & Dokumen Identitas</h2>

          {canUpload ? (
            <form className="stack-sm" noValidate onSubmit={handleSubmit(onSubmit)}>
              <Input
                compact
                label="Nama Lengkap Sesuai KTP"
                error={errors.fullName?.message}
                {...register('fullName')}
              />
              <Input
                compact
                label="Nomor Telepon / WhatsApp"
                placeholder="081234567890"
                error={errors.phoneNumber?.message}
                {...register('phoneNumber')}
              />
              <Input
                compact
                label="Nomor Identitas (NIK / KTP)"
                placeholder="Alfanumerik 6–32 karakter"
                error={errors.idNumber?.message}
                {...register('idNumber')}
              />
              <FileUpload
                label="Unggah Foto / Scan KTP"
                file={docFile}
                onChange={(f) => {
                  setDocFile(f);
                  if (f) setFileError(null);
                }}
                error={fileError}
                allowPdf
              />
              <Button
                type="submit"
                variant="primary"
                size="cta"
                block
                loading={uploadMutation.isPending}
              >
                {uploadMutation.isPending ? 'Mengunggah...' : 'Kirim Dokumen Identitas'}
              </Button>
            </form>
          ) : (
            <div className="stack-sm" style={{ fontSize: '0.88rem' }}>
              <div className="card-subtle stack-xs">
                <div>
                  <strong>Nomor Identitas:</strong>{' '}
                  <span className="font-mono">{current?.idNumber || '-'}</span>
                </div>
                <div>
                  <strong>Versi Terkini:</strong> v{current?.version || 1}
                </div>
                {current?.verifiedAt && (
                  <div>
                    <strong>Diverifikasi:</strong> {formatDateTimeWIB(current.verifiedAt)}
                  </div>
                )}
              </div>
              <PrivateFileViewer
                fileUrl={current?.fileUrl}
                fallbackLabel="Dokumen KTP Terakhir"
              />
            </div>
          )}
        </Card>

        <Card style={{ gap: 12 }}>
          <h2 className="rk-h2">Riwayat Unggahan</h2>
          {history.length === 0 ? (
            <EmptyState
              title="Belum ada riwayat"
              description="Unggahan dokumen identitas Anda akan tercatat di sini."
            />
          ) : (
            <div className="stack-sm">
              {history.map((item) => (
                <div key={item.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                  <div className="row-between">
                    <strong>Versi v{item.version}</strong>
                    <StatusBadge status={item.status} />
                  </div>
                  <span className="text-muted">Dikirim: {formatDateTimeWIB(item.createdAt)}</span>
                  {item.reason && <span>Alasan: {item.reason}</span>}
                  {item.fixInstruction && <span>Instruksi: {item.fixInstruction}</span>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
