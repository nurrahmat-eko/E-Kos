import { useState } from 'react';
import { DEMO_USERS } from '@/services/demoData';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminUsersPage() {
  const [users, setUsers] = useState(DEMO_USERS);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);
  const [error, setError] = useState(null);

  const handleResetPassword = (u) => {
    const generated = `EKos#${Math.random().toString(36).slice(2, 10)}`;
    setTempPasswordInfo({ userName: u.name, password: generated });
  };

  const handleToggleStatus = (u) => {
    setError(null);
    if (u.status === 'ACTIVE' && u.isActiveTenant) {
      setError(
        'Akun tidak dapat dinonaktifkan karena masih memiliki sewa aktif, pembayaran menunggu verifikasi, atau refund yang belum selesai (SRS-1.3).'
      );
      return;
    }
    setUsers((prev) =>
      prev.map((item) =>
        item.id === u.id
          ? { ...item, status: item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' }
          : item
      )
    );
  };

  return (
    <div className="stack-lg">
      <div className="stack-xs">
        <h1 style={{ fontSize: '1.55rem' }}>Kelola Akun Pengguna</h1>
        <p className="text-muted" style={{ fontSize: '0.84rem' }}>
          Reset kata sandi menghasilkan sandi sementara tampil satu kali dan memaksa pengguna menggantinya saat login (SRS-1.2).
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {tempPasswordInfo && (
        <div className="alert alert-warning">
          <div className="stack-xs" style={{ width: '100%' }}>
            <strong>Kata Sandi Sementara untuk {tempPasswordInfo.userName} (Tampil Satu Kali!)</strong>
            <div className="row-between card" style={{ padding: '0.65rem 0.9rem' }}>
              <span className="font-mono" style={{ fontWeight: 700, fontSize: '1rem' }}>
                {tempPasswordInfo.password}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setTempPasswordInfo(null)}
              >
                Tutup
              </button>
            </div>
            <span style={{ fontSize: '0.78rem' }}>
              Simpan atau berikan kata sandi ini sekarang. Setelah ditutup, sandi tidak dapat dilihat kembali.
            </span>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Pengguna</th>
              <th>Konteks Peran</th>
              <th>Identitas</th>
              <th>Status Akun</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>{u.email}</div>
                </td>
                <td>{u.isActiveTenant ? 'Penyewa Aktif' : 'Calon Penyewa'}</td>
                <td><StatusBadge status={u.identityStatus} /></td>
                <td><StatusBadge status={u.status} /></td>
                <td>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={() => handleResetPassword(u)}
                    >
                      Reset Sandi
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-secondary'}`}
                      onClick={() => handleToggleStatus(u)}
                    >
                      {u.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
