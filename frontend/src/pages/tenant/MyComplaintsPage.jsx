import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createComplaint, listMyComplaints } from '@/features/complaints/complaints.api';
import { applyFieldErrors } from '@/features/auth/auth.schema';
import { complaintSchema } from '@/features/portal/portal.schema';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { FileUpload } from '@/components/ui/FileUpload';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function MyComplaintsPage() {
  const queryClient = useQueryClient();
  const { isActiveTenant } = useAuth();
  const [page, setPage] = useState(1);
  const [attachment, setAttachment] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(complaintSchema),
    defaultValues: { title: '', description: '' },
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'me', { page, limit: 20 }],
    queryFn: () => listMyComplaints({ page, limit: 20 }),
  });

  const createMutation = useMutation({
    mutationFn: createComplaint,
    onSuccess: async () => {
      reset();
      setAttachment(null);
      setErrorMsg(null);
      setSuccessMsg('Pengaduan berhasil dikirim. Pengelola akan segera menindaklanjuti.');
      await queryClient.invalidateQueries({ queryKey: ['complaints', 'me'] });
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      const mapped = applyFieldErrors(apiErr, setError, ['title', 'description']);
      if (!mapped) {
        setErrorMsg(apiErr.message);
      }
    },
  });

  const complaints = data?.items ?? [];

  const onSubmit = (values) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    createMutation.mutate({ ...values, attachment });
  };

  return (
    <div className="rk-stack">
      {isActiveTenant ? (
        <Card
          as="form"
          className="rk-card--panel"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          style={{ gap: 12 }}
        >
          {errorMsg && (
            <div className="rk-notice rk-notice--danger" role="alert">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rk-notice rk-notice--success" role="status">
              {successMsg}
            </div>
          )}
          <Input
            compact
            label="Judul"
            placeholder="Mis. keran bocor"
            error={errors.title?.message}
            {...register('title')}
          />
          <label className="rk-field">
            <span className="rk-field-label">Ceritakan</span>
            <textarea
              className={`rk-textarea ${errors.description ? 'rk-control--invalid' : ''}`}
              rows={3}
              placeholder="Jelaskan lokasi dan detail kendala yang terjadi..."
              {...register('description')}
            />
            {errors.description && (
              <span className="rk-field-error" role="alert">
                {errors.description.message}
              </span>
            )}
          </label>
          <FileUpload
            label="Foto (opsional)"
            hint="JPG atau PNG · Maksimal 5 MB"
            allowPdf={false}
            file={attachment}
            onChange={setAttachment}
          />
          <Button type="submit" variant="primary" block loading={createMutation.isPending}>
            {createMutation.isPending ? 'Mengirim...' : 'Kirim pengaduan'}
          </Button>
        </Card>
      ) : (
        <div className="rk-notice rk-notice--info" role="status">
          Pengiriman pengaduan baru hanya tersedia bagi penyewa dengan masa sewa aktif.
        </div>
      )}

      <h2 className="rk-h2">Pengaduanku</h2>

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState message={extractApiError(error).message} onRetry={() => refetch()} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="Belum ada pengaduan"
          description="Pengaduan fasilitas kamar yang Anda kirim akan tercatat di sini."
        />
      ) : (
        <div className="rk-stack">
          {complaints.map((c) => (
            <Card key={c.id} className="rk-card--panel">
              <div className="rk-row">
                <strong>{c.title}</strong>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-muted">
                Dikirim {formatDateTimeWIB(c.createdAt)}. {c.description}
              </p>

              {c.attachmentUrl && (
                <PrivateFileViewer fileUrl={c.attachmentUrl} fallbackLabel="Lampiran Pengaduan" />
              )}

              {(c.notes || []).length > 0 && (
                <div className="rk-stack-xs">
                  {c.notes.map((note) => (
                    <div key={note.id} className="rk-subcard" style={{ fontSize: '0.8125rem' }}>
                      <strong className="text-primary" style={{ fontSize: '0.75rem' }}>
                        Catatan pengelola · {formatDateTimeWIB(note.createdAt)}
                      </strong>
                      <span>{note.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />
    </div>
  );
}
