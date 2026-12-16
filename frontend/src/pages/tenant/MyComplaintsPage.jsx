import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createComplaint, listMyComplaints } from '@/features/complaints/complaints.api';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUpload } from '@/components/ui/FileUpload';
import { Modal } from '@/components/ui/Modal';
import { PrivateFileViewer } from '@/components/feedback/PrivateFileViewer';

export function MyComplaintsPage() {
  const queryClient = useQueryClient();
  const { isActiveTenant } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'me', { page: 1, limit: 50 }],
    queryFn: () => listMyComplaints({ page: 1, limit: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: createComplaint,
    onSuccess: async () => {
      setShowForm(false);
      setTitle('');
      setDescription('');
      setAttachment(null);
      setErrorMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['complaints', 'me'] });
    },
    onError: (err) => setErrorMsg(extractApiError(err).message),
  });

  const complaints = data?.items ?? [];

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg(null);
    createMutation.mutate({ title: title.trim(), description: description.trim(), attachment });
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Pengaduan Penghuni</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Laporkan kendala fasilitas kamar dan pantau catatan tindak lanjut dari Admin.
          </p>
        </div>
        {isActiveTenant && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setErrorMsg(null);
              setShowForm(true);
            }}
          >
            + Buat Pengaduan
          </button>
        )}
      </div>

      <Modal
        open={showForm && isActiveTenant}
        title="Buat Pengaduan Baru"
        subtitle="Sampaikan kendala fasilitas kamar beserta foto pendukung jika perlu."
        onClose={() => setShowForm(false)}
      >
        <form className="stack-sm" onSubmit={handleSubmit}>
          {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
          <label className="field">
            <span className="field-label">Judul Pengaduan (5–120 karakter)</span>
            <input
              className="input"
              required
              minLength={5}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Deskripsi Masalah</span>
            <textarea
              className="textarea"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <FileUpload
            label="Lampiran Foto (Opsional)"
            hint="JPG atau PNG · Maksimal 5 MB"
            allowPdf={false}
            file={attachment}
            onChange={setAttachment}
          />
          <div className="row" style={{ justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.25rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(false)}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Mengirim...' : 'Kirim Pengaduan'}
            </button>
          </div>
        </form>
      </Modal>

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat daftar pengaduan...</div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>Coba Lagi</button>
        </div>
      ) : complaints.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">Belum ada pengaduan yang dikirim.</p>
        </div>
      ) : (
        <div className="stack-sm">
          {complaints.map((c) => (
            <div key={c.id} className="card stack-sm">
              <div className="row-between">
                <div>
                  <strong>{c.title}</strong>
                  <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {formatDateTimeWIB(c.createdAt)}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>{c.description}</p>

              {c.attachmentUrl && (
                <PrivateFileViewer fileUrl={c.attachmentUrl} fallbackLabel="Lampiran Pengaduan" />
              )}

              {(c.notes || []).length > 0 && (
                <div className="stack-xs">
                  {c.notes.map((note) => (
                    <div key={note.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                      <span className="text-secondary" style={{ fontWeight: 700, fontSize: '0.75rem' }}>
                        Tindak Lanjut Admin · {formatDateTimeWIB(note.createdAt)}
                      </span>
                      <span>{note.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
