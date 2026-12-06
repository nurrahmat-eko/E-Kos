import { useState } from 'react';
import { DEMO_ROOMS } from '@/services/demoData';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminRoomsPage() {
  const [rooms, setRooms] = useState(DEMO_ROOMS);

  const handleStatusChange = (id, nextStatus) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus, leaseEndedNeedsAction: false } : r))
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Kelola Kamar & Tipe Kamar</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Status <strong>Terkunci</strong> hanya diatur otomatis oleh sistem. Kamar dengan sewa Aktif tidak dapat diubah statusnya secara manual (SRS-2.2).
        </p>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Kamar</th>
              <th>Tipe & Harga/Bln</th>
              <th>Status</th>
              <th>Ubah Status Manual</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => {
              const lockedOrActive =
                room.status === ROOM_STATUS.LOCKED ||
                (room.status === ROOM_STATUS.OCCUPIED && !room.leaseEndedNeedsAction);

              return (
                <tr key={room.id}>
                  <td>
                    <strong>Kamar {room.roomNumber}</strong>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>Lantai {room.floor}</div>
                  </td>
                  <td>
                    <div>{room.roomType.name}</div>
                    <div className="tabular text-primary" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      {formatIDR(room.roomType.monthlyPrice)}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={room.status} />
                  </td>
                  <td>
                    {lockedOrActive ? (
                      <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                        Terkunci oleh sistem / sewa aktif
                      </span>
                    ) : (
                      <select
                        className="select"
                        style={{ maxWidth: 180 }}
                        value={room.status === ROOM_STATUS.MAINTENANCE ? ROOM_STATUS.MAINTENANCE : ROOM_STATUS.AVAILABLE}
                        onChange={(e) => handleStatusChange(room.id, e.target.value)}
                      >
                        <option value={ROOM_STATUS.AVAILABLE}>Tersedia</option>
                        <option value={ROOM_STATUS.MAINTENANCE}>Dalam Perawatan</option>
                      </select>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
