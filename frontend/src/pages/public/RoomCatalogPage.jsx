import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { listPublicRooms } from '@/features/rooms/rooms.api';
import { resolvePublicFileUrl } from '@/services/fileService';
import { ROOM_STATUS } from '@/constants/enums';
import { formatIDR } from '@/utils/currency.util';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RoomIllustration } from '@/components/ui/RoomIllustration';

const ACCENTS = ['#E9D9C8', '#DCE6DE', '#EDE3D4', '#E6DED5'];

export function RoomCatalogPage() {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const queryParams = {
    page: 1,
    limit: 50,
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'rooms', queryParams],
    queryFn: () => listPublicRooms(queryParams),
  });

  const filteredRooms = useMemo(() => {
    const items = data?.items ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (room) =>
        room.roomNumber.toLowerCase().includes(q) ||
        (room.roomType?.name || '').toLowerCase().includes(q)
    );
  }, [data?.items, search]);

  return (
    <div className="container page-section stack-lg">
      {/* Compact Anti-Clutter Header + 1-Row Filter */}
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.65rem' }}>Katalog Kamar Kos</h1>
          <p className="text-muted" style={{ fontSize: '0.86rem' }}>
            Pilih kamar berstatus <strong>Tersedia</strong> untuk melihat rincian harga 1, 6, atau 12 bulan.
          </p>
        </div>

        <div className="row" style={{ width: '100%', maxWidth: 420 }}>
          <input
            type="search"
            className="input"
            placeholder="Cari nomor atau tipe kamar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 170, flexShrink: 0 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status kamar"
          >
            <option value="ALL">Semua Status</option>
            <option value={ROOM_STATUS.AVAILABLE}>Tersedia</option>
            <option value={ROOM_STATUS.LOCKED}>Terkunci</option>
            <option value={ROOM_STATUS.OCCUPIED}>Terisi</option>
            <option value={ROOM_STATUS.MAINTENANCE}>Perawatan</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Memuat daftar kamar...
        </div>
      ) : isError ? (
        <div className="alert alert-danger row-between">
          <span>{extractApiError(error).message}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
            Coba Lagi
          </button>
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p className="text-muted">Tidak ada kamar yang sesuai dengan filter pencarian Anda.</p>
        </div>
      ) : (
        <div className="grid-3">
          {filteredRooms.map((room, idx) => (
            <Link
              key={room.id}
              to={`/rooms/${room.id}`}
              className="card stack-sm"
              style={{ padding: 0, overflow: 'hidden' }}
            >
              <div style={{ position: 'relative', aspectRatio: '16 / 10' }}>
                {room.photos?.[0] ? (
                  <img
                    src={resolvePublicFileUrl(room.photos[0])}
                    alt={`Kamar ${room.roomNumber}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <RoomIllustration
                    accent={ACCENTS[idx % ACCENTS.length]}
                    label={`Kamar ${room.roomNumber}`}
                  />
                )}
                <div style={{ position: 'absolute', top: 12, left: 12 }}>
                  <StatusBadge status={room.status} />
                </div>
              </div>
              <div className="stack-sm" style={{ padding: '1rem' }}>
                <div>
                  <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                    {room.roomType?.name || 'Tipe Kamar'}
                  </div>
                  <strong style={{ fontSize: '1.05rem' }}>Kamar {room.roomNumber}</strong>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {(room.roomType?.facilities || []).slice(0, 3).map((fac) => (
                    <span key={fac} className="chip">✓ {fac}</span>
                  ))}
                </div>
                <div
                  className="row-between"
                  style={{ paddingTop: '0.6rem', borderTop: '1px solid var(--color-bg-subtle)' }}
                >
                  <div className="tabular text-primary" style={{ fontWeight: 700 }}>
                    {room.monthlyPrice ? (
                      <>
                        {formatIDR(room.monthlyPrice)}
                        <span className="text-muted" style={{ fontWeight: 400, fontSize: '0.78rem' }}>/bln</span>
                      </>
                    ) : (
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>Belum ada harga</span>
                    )}
                  </div>
                  <span className="btn btn-sm btn-outline">Lihat Detail</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
