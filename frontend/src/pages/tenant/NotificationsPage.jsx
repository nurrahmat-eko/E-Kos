import { useState } from 'react';
import { DEMO_NOTIFICATIONS } from '@/services/demoData';
import { formatDateTimeWIB } from '@/utils/date.util';

export function NotificationsPage() {
  const [items, setItems] = useState(DEMO_NOTIFICATIONS);

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const markOneRead = (id) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Notifikasi Portal</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Pengingat masa sewa (H-7 & H-3), tagihan, serta perubahan status transaksi Anda (BR-20).
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead}>
          Tandai Semua Dibaca
        </button>
      </div>

      <div className="stack-sm">
        {items.map((n) => (
          <div
            key={n.id}
            onClick={() => markOneRead(n.id)}
            className="card stack-xs"
            style={{
              cursor: 'pointer',
              borderColor: n.isRead ? 'var(--color-border)' : 'var(--color-primary)',
              background: n.isRead ? 'var(--color-surface)' : 'var(--color-primary-soft)',
            }}
          >
            <div className="row-between">
              <strong>{n.title}</strong>
              {!n.isRead && <span className="badge badge-warning">Baru</span>}
            </div>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>{n.message}</p>
            <span className="text-muted" style={{ fontSize: '0.74rem' }}>
              {formatDateTimeWIB(n.createdAt)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
