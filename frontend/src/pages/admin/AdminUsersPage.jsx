import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listAdminUsers,
  resetUserPassword,
  updateUserStatus,
} from '@/features/users/users.api';
import { ACCOUNT_STATUS } from '@/constants/enums';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const queryParams = {
    page: 1,
    limit: 50,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
  };

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', queryParams],
    queryFn: () => listAdminUsers(queryParams),
  });

  const resetMutation = useMutation({
    mutationFn: ({ id }) => resetUserPassword(id),
    onSuccess: (res, vars) => {
      setErrorMsg(null);
      setTempPasswordInfo({ userName: vars.name, password: res.temporaryPassword });
    },
    onError: (err) => setErrorMsg(extractApiError(err).message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateUserStatus(id, status),
    onSuccess: async () => {
      setErrorMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => setErrorMsg(extractApiError(err).message),
  });

  const users = usersQuery.data?.items ?? [];

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-xs">
          <h1 style={{ fontSize: '1.55rem' }}>Kelola Akun Pengguna</h1>
          <p className="text-muted" style={{ fontSize: '0.84rem' }}>
            Reset kata sandi menghasilkan sandi sementara tampil satu kali dan memaksa pengguna menggantinya saat login (SRS-1.2).
          </p>
        </div>

        <div className="row" style={{ width: '100%', maxWidth: 380 }}>
          <input
            type="search"
            className="input"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 145, flexShrink: 0 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Semua</option>
            <option value={ACCOUNT_STATUS.ACTIVE}>Aktif</option>
            <option value={ACCOUNT_STATUS.INACTIVE}>Nonaktif</option>
          </select>
        </div>
      </div>

      {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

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

      {usersQuery.isLoading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>Memuat daftar pengguna...</div>
      ) : (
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
                  <td>
                    {u.role === 'ADMIN'
                      ? 'Admin'
                      : u.hasActiveLease
                        ? 'Penyewa Aktif'
                        : 'Calon Penyewa'}
                  </td>
                  <td><StatusBadge status={u.identityStatus} /></td>
                  <td><StatusBadge status={u.status} /></td>
                  <td>
                    <div className="row" style={{ gap: '0.4rem' }}>
                      <button
                        type="button"
                        disabled={resetMutation.isPending}
                        className="btn btn-sm btn-outline"
                        onClick={() => resetMutation.mutate({ id: u.id, name: u.name })}
                      >
                        Reset Sandi
                      </button>
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        className={`btn btn-sm ${u.status === ACCOUNT_STATUS.ACTIVE ? 'btn-danger' : 'btn-secondary'}`}
                        onClick={() =>
                          statusMutation.mutate({
                            id: u.id,
                            status:
                              u.status === ACCOUNT_STATUS.ACTIVE
                                ? ACCOUNT_STATUS.INACTIVE
                                : ACCOUNT_STATUS.ACTIVE,
                          })
                        }
                      >
                        {u.status === ACCOUNT_STATUS.ACTIVE ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
