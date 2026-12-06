import { useState } from 'react';
import { DEMO_LEASE, DEMO_ROOMS, DEMO_USERS } from '@/services/demoData';
import { IDENTITY_STATUS, ROOM_STATUS } from '@/constants/enums';
import { formatDateWIB } from '@/utils/date.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminLeasesPage() {
  const [leases, setLeases] = useState([
    { ...DEMO_LEASE, tenantName: 'Raka Pratama' },
    {
      id: 'lease-manual-1',
      tenantName: 'Siti Rahma',
      roomNumber: 'B-201',
      roomType: 'Studio Balkon Sage',
      startDate: '2026-12-01',
      endDate: '2027-06-01',
      accumulatedMonths: 0,
      status: 'ACTIVE',
      isManual: true,
    },
  ]);
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState('Siti Rahma');
  const [selectedRoom, setSelectedRoom] = useState('A-101');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2027-06-01');

  const eligibleUsers = DEMO_USERS.filter(
    (u) => u.identityStatus === IDENTITY_STATUS.APPROVED && !u.isActiveTenant
  );
  const availableRooms = DEMO_ROOMS.filter((r) => r.status === ROOM_STATUS.AVAILABLE);

  const handleCreateManual = (e) => {
    e.preventDefault();
    setLeases((prev) => [
      {
        id: `lease-manual-${Date.now()}`,
        tenantName: selectedUser,
        roomNumber: selectedRoom,
        roomType: 'Sewa Manual',
        startDate,
        endDate,
        accumulatedMonths: 0,
        status: 'ACTIVE',
        isManual: true,
      },
      ...prev,
    ]);
    setShowManualForm(false);
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Daftar Sewa & Sewa Manual</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Admin dapat membuat sewa manual bagi penghuni di luar alur pembayaran aplikasi (FR-21).
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowManualForm((v) => !v)}
        >
          {showManualForm ? 'Tutup Form' : '+ Buat Sewa Manual'}
        </button>
      </div>

      {showManualForm && (
        <form className="card stack-sm" onSubmit={handleCreateManual}>
          <h2 style={{ fontSize: '1.1rem' }}>Buat Sewa Manual (Tanpa Transaksi Pembayaran)</h2>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Akun Pengguna (Identitas Disetujui)</span>
              <select className="select" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                {eligibleUsers.map((u) => (
                  <option key={u.id} value={u.name}>{u.name} ({u.email})</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Kamar Tersedia</span>
              <select className="select" value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)}>
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.roomNumber}>Kamar {r.roomNumber} · {r.roomType.name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Tanggal Mulai (≤ Hari Ini WIB)</span>
              <input type="date" className="input" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Tanggal Akhir (≥ Hari Ini WIB)</span>
              <input type="date" className="input" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            Aktifkan Sewa Manual & Catat AuditLog
          </button>
        </form>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Penyewa</th>
              <th>Kamar</th>
              <th>Masa Sewa (WIB)</th>
              <th>Sumber</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {leases.map((lease) => (
              <tr key={lease.id}>
                <td><strong>{lease.tenantName}</strong></td>
                <td>Kamar {lease.roomNumber}</td>
                <td>
                  {formatDateWIB(lease.startDate)} – {formatDateWIB(lease.endDate)}
                </td>
                <td>
                  {lease.isManual ? (
                    <StatusBadge status="MANUAL" labelOverride="Dibuat Manual" variantOverride="info" />
                  ) : (
                    <span>Aplikasi</span>
                  )}
                </td>
                <td>
                  <StatusBadge status={lease.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
