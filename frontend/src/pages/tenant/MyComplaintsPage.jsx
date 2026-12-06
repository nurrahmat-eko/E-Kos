import { useState } from 'react';
import { DEMO_COMPLAINTS } from '@/services/demoData';
import { COMPLAINT_STATUS } from '@/constants/enums';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FileUpload } from '@/components/ui/FileUpload';

export function MyComplaintsPage() {
  const { isActiveTenant } = useAuth();
  const [complaints, setComplaints] = useState(DEMO_COMPLAINTS);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setComplaints((prev) => [
      {
        id: `cmp-${Date.now()}`,
        title,
        description,
        status: COMPLAINT_STATUS.SUBMITTED,
        createdAt: new Date().toISOString(),
        notes: [],
      },
      ...prev,
    ]);
    setShowForm(false);
    setTitle('');
    setDescription('');
    setAttachment(null);
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Pengaduan Penghuni</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Laporkan kendala fasilitas kamar dan pantau catatan tindak lanjut dari Admin (BR-17).
          </p>
        </div>
        {isActiveTenant && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Tutup' : '+ Buat Pengaduan'}
          </button>
        )}
      </div>

      {showForm && isActiveTenant && (
        <form className="card stack-sm" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Judul Pengaduan (5–120 karakter)</span>
            <input className="input" required minLength={5} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Deskripsi Masalah</span>
            <textarea className="textarea" rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <FileUpload
            label="Lampiran Foto (Opsional)"
            hint="JPG atau PNG · Maksimal 5 MB"
            allowPdf={false}
            file={attachment}
            onChange={setAttachment}
          />
          <button type="submit" className="btn btn-primary btn-block">
            Kirim Pengaduan
          </button>
        </form>
      )}

      <div className="stack-sm">
        {complaints.map((c) => {
          // Hanya tampilkan catatan yang bukan internal (BR-17)
          const visibleNotes = c.notes.filter((n) => !n.isInternal);
          return (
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
              {visibleNotes.length > 0 && (
                <div className="stack-xs">
                  {visibleNotes.map((note) => (
                    <div key={note.id} className="card-subtle stack-xs" style={{ fontSize: '0.82rem' }}>
                      <span className="text-secondary" style={{ fontWeight: 700, fontSize: '0.75rem' }}>
                        {note.author} · {formatDateTimeWIB(note.createdAt)}
                      </span>
                      <span>{note.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
