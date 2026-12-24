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
  const [showForm, setShowForm] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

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
      setShowForm(false);
      reset();
      setAttachment(null);
      setErrorMsg(null);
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
    createMutation.mutate({ ...values, attachment });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 className="rk-h1" style={{ fontSize: 'clamp(1.5rem, 5.5vw, 2rem)' }}>
            Pengaduan Penghuni
          </h1>
          <p className="text-muted">
            Laporkan kendala fasilitas kamar dan pantau catatan tindak lanjut dari pengelola.
          </p>
        </div>
        {isActiveTenant && (
          <Button variant="primary" size="sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Tutup' : '+ Buat Pengaduan'}
          </Button>
        )}
      </div>

      {showForm && isActiveTenant && (
        <Card as="form" noValidate onSubmit={handleSubmit(onSubmit)} style={{ gap: 12 }}>
          {errorMsg && (
            <div className="alert alert-danger" role="alert">
              {errorMsg}
            </div>
          )}
          <Input
            compact
            label="Judul Pengaduan (5–120 karakter)"
            error={errors.title?.message}
            {...register('title')}
          />
          <label className="field">
            <span className="field-label">Deskripsi Masalah</span>
            <textarea
              className={`textarea ${errors.description ? 'rk-input--invalid' : ''}`}
              rows={3}
              {...register('description')}
            />
            {errors.description && (
              <span className="rk-field-error" role="alert">
                {errors.description.message}
              </span>
            )}
          </label>
          <FileUpload
            label="Lampiran Foto (Opsional)"
            hint="JPG atau PNG · Maksimal 5 MB"
            allowPdf={false}
            file={attachment}
            onChange={setAttachment}
          />
          <Button
            type="submit"
            variant="primary"
            size="cta"
            block
            loading={createMutation.isPending}
          >
            {createMutation.isPending ? 'Mengirim...' : 'Kirim Pengaduan'}
          </Button>
        </Card>
      )}

      {isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : isError ? (
        <ErrorState
          message={extractApiError(error).message}
          onRetry={() => refetch()}
        />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="Belum ada pengaduan"
          description="Pengaduan fasilitas kamar yang Anda kirim akan tercatat di sini."
        />
      ) : (
        <div className="stack-sm">
          {complaints.map((c) => (
            <Card key={c.id} style={{ gap: 10 }}>
              <div className="row-between">
                <div>
                  <strong>{c.title}</strong>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {formatDateTimeWIB(c.createdAt)}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-muted" style={{ fontSize: '0.88rem' }}>{c.description}</p>

              {c.attachmentUrl && (
                <PrivateFileViewer fileUrl={c.attachmentUrl} fallbackLabel="Lampiran Pengaduan" />
              )}

              {(c.notes || []).length > 0 && (
                <div className="stack-xs">
                  {c.notes.map((note) => (
                    <div key={note.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                      <span className="text-primary" style={{ fontWeight: 700, fontSize: '0.75rem' }}>
                        Tindak Lanjut Pengelola · {formatDateTimeWIB(note.createdAt)}
                      </span>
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
