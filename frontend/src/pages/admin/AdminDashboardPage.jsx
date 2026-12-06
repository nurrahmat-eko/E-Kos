import { Link } from 'react-router-dom';
import { ROUTES } from '@/routes/routePaths';
import {
  DEMO_ADMIN_IDENTITIES,
  DEMO_PAYMENTS,
  DEMO_REFUNDS,
  DEMO_ROOMS,
} from '@/services/demoData';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OverdueReviewBadge } from '@/components/feedback/OverdueReviewBadge';

export function AdminDashboardPage() {
  const counts = {
    available: DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.AVAILABLE).length,
    locked: DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.LOCKED).length,
    occupied: DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.OCCUPIED).length,
    maintenance: DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.MAINTENANCE).length,
  };

  const lockedRooms = DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.LOCKED);
  const endedOccupiedRooms = DEMO_ROOMS.filter((r) => r.leaseEndedNeedsAction);

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.6rem' }}>Dashboard Operasional Admin</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Pantau kamar terkunci, antrean verifikasi, penanda terlambat ditinjau, dan tindakan mendesak hari ini.
          </p>
        </div>
        <Link to={ROUTES.ADMIN_LEASES} className="btn btn-primary btn-sm">
          + Buat Sewa Manual
        </Link>
      </div>

      {/* 4 Kartu Status Kamar */}
      <div className="grid-4">
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.AVAILABLE} />
          <strong style={{ fontSize: '1.5rem' }}>{counts.available}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>Siap disewa langsung</span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.LOCKED} />
          <strong style={{ fontSize: '1.5rem' }}>{counts.locked}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
            {lockedRooms[0] ? `${lockedRooms[0].roomNumber} · Terkunci ${lockedRooms[0].lockedHours} jam` : 'Tidak ada kamar terkunci'}
          </span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.OCCUPIED} />
          <strong style={{ fontSize: '1.5rem' }}>{counts.occupied}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
            {endedOccupiedRooms.length} sewa berakhir perlu aksi
          </span>
        </div>
        <div className="card stack-xs">
          <StatusBadge status={ROOM_STATUS.MAINTENANCE} />
          <strong style={{ fontSize: '1.5rem' }}>{counts.maintenance}</strong>
          <span className="text-muted" style={{ fontSize: '0.76rem' }}>Peremajaan / servis</span>
        </div>
      </div>

      {/* Antrean Prioritas & Kamar Perlu Tindakan */}
      <div className="grid-2">
        <div className="card stack-sm">
          <div className="row-between">
            <strong>Antrean Menunggu Keputusan</strong>
            <Link to={ROUTES.ADMIN_PAYMENTS} className="text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              Buka Antrean →
            </Link>
          </div>

          {DEMO_PAYMENTS.filter((p) => p.status === 'PENDING_VERIFICATION').map((p) => (
            <div key={p.id} className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.85rem' }}>
                  Pembayaran · Kamar {p.roomNumber} ({formatIDR(p.amount)})
                </strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  Menunggu {p.waitingHours} jam (Target 24 jam)
                </span>
              </div>
              <OverdueReviewBadge show={p.isOverdueReview} />
            </div>
          ))}

          {DEMO_ADMIN_IDENTITIES.filter((i) => i.status === 'PENDING_VERIFICATION').map((i) => (
            <div key={i.id} className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.85rem' }}>Identitas · {i.userName}</strong>
                <span className="text-danger" style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                  {i.isIdNumberInActiveLease ? '⚠ NIK sedang dipakai pada sewa aktif lain (BR-11)' : `Menunggu ${i.waitingHours} jam`}
                </span>
              </div>
              <StatusBadge status={i.status} />
            </div>
          ))}

          {DEMO_REFUNDS.map((r) => (
            <div key={r.id} className="card-subtle row-between">
              <div className="stack-xs">
                <strong style={{ fontSize: '0.85rem' }}>Refund · {r.transactionCode}</strong>
                <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                  Menunggu {r.waitingHours} jam (Batas 48 jam)
                </span>
              </div>
              <OverdueReviewBadge show={r.isOverdueReview} />
            </div>
          ))}
        </div>

        <div className="card stack-sm">
          <strong>Kamar dari Sewa Berakhir (Menunggu Tindakan Admin)</strong>
          {endedOccupiedRooms.map((room) => (
            <div key={room.id} className="alert alert-warning">
              <div className="stack-xs" style={{ width: '100%' }}>
                <strong>Kamar {room.roomNumber} · {room.roomType.name}</strong>
                <span style={{ fontSize: '0.8rem' }}>
                  Sewa berakhir otomatis pukul 00:00 WIB, namun status kamar masih <strong>Terisi</strong> (BR-19). Perbarui setelah serah terima kunci.
                </span>
                <div style={{ marginTop: '0.35rem' }}>
                  <Link to={ROUTES.ADMIN_ROOMS} className="btn btn-sm btn-secondary">
                    Kelola Status Kamar
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
