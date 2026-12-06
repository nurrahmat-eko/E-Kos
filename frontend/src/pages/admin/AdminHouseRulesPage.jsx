import { useState } from 'react';
import { DEMO_HOUSE_RULE } from '@/services/demoData';
import { formatDateTimeWIB } from '@/utils/date.util';

export function AdminHouseRulesPage() {
  const [currentVersion, setCurrentVersion] = useState(DEMO_HOUSE_RULE.version);
  const [content, setContent] = useState(DEMO_HOUSE_RULE.rules.join('\n'));
  const [publishedAt, setPublishedAt] = useState(DEMO_HOUSE_RULE.publishedAt);

  const handlePublish = (e) => {
    e.preventDefault();
    setCurrentVersion((v) => v + 1);
    setPublishedAt(new Date().toISOString());
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Peraturan Kos Berversi</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Setiap pembaruan membuat versi baru (v{currentVersion + 1}) agar persetujuan lama tetap merujuk versi yang disetujui saat itu (SRS-2.2).
          </p>
        </div>
        <span className="badge badge-success">Versi Aktif v{currentVersion}</span>
      </div>

      <form className="card stack-md" onSubmit={handlePublish}>
        <label className="field">
          <span className="field-label">Isi Peraturan Kos (1 pasal per baris)</span>
          <textarea
            className="textarea"
            rows={7}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <div className="row-between">
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
            Terakhir terbit: {formatDateTimeWIB(publishedAt)}
          </span>
          <button type="submit" className="btn btn-primary">
            Terbitkan Versi v{currentVersion + 1}
          </button>
        </div>
      </form>
    </div>
  );
}
