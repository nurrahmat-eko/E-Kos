import { useState } from 'react';
import { DEMO_ADMIN_IDENTITIES } from '@/services/demoData';
import { IDENTITY_STATUS } from '@/constants/enums';
import { formatDateTimeWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';

export function AdminIdentitiesPage() {
  const [items, setItems] = useState(DEMO_ADMIN_IDENTITIES);

  const decide = (id, status) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Antrean Verifikasi Identitas</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Sistem otomatis menampilkan penanda risiko jika NIK sedang dipakai pada sewa aktif lain atau akun bermasalah (BR-11).
        </p>
      </div>

      <div className="stack-md">
        {items.map((item) => (
          <div key={item.id} className="card stack-sm">
            <div className="row-between">
              <div className="stack-xs">
                <strong>{item.userName} · Unggahan v{item.version}</strong>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                  {item.email} · NIK: <span className="font-mono">{item.idNumber}</span> · {formatDateTimeWIB(item.submittedAt)}
                </span>
              </div>
              <div className="row" style={{ gap: '0.4rem' }}>
                <OverdueReviewBadge show={item.isOverdueReview} />
                <StatusBadge status={item.status} />
              </div>
            </div>

            {item.isIdNumberInActiveLease && (
              <div className="alert alert-danger">
                <strong>⚠ Penanda Risiko BR-11:</strong> Nomor identitas ini sedang dipakai pada sewa aktif akun lain. Pembayaran sewa awal akun ini akan diblokir keras oleh sistem.
              </div>
            )}

            <div className="grid-3">
              <button
                type="button"
                className="btn btn-sm btn-secondary btn-block"
                onClick={() => decide(item.id, IDENTITY_STATUS.APPROVED)}
              >
                Setujui
              </button>
              <button
                type="button"
                className="btn btn-sm btn-warning btn-block"
                onClick={() => decide(item.id, IDENTITY_STATUS.NEEDS_REVISION)}
              >
                Minta Perbaikan
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger btn-block"
                onClick={() => decide(item.id, IDENTITY_STATUS.REJECTED_FINAL)}
              >
                Tolak Final
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
