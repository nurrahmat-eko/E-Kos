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
import { Pagination } from '@/components/ui/Pagination';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const queryParams = {
    page,
    limit: 20,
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
      setCopied(false);
      setConfirmState(null);
      setTempPasswordInfo({ userName: vars.name, password: res.temporaryPassword });
    },
    onError: (err) => {
      setConfirmState(null);
      setErrorMsg(extractApiError(err).message);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateUserStatus(id, status),
    onSuccess: async () => {
      setErrorMsg(null);
      setConfirmState(null);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (err) => {
      setConfirmState(null);
      setErrorMsg(extractApiError(err).message);
    },
  });

  const handleCopyPassword = async () => {
    if (!tempPasswordInfo?.password) return;
    try {
      await navigator.clipboard.writeText(tempPasswordInfo.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Gagal menyalin kata sandi ke clipboard.');
    }
  };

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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="select"
            style={{ width: 145, flexShrink: 0 }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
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
              <div className="row" style={{ gap: '0.4rem' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={handleCopyPassword}
                >
                  {copied ? 'Tersalin ✓' : 'Salin Sandi'}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => setTempPasswordInfo(null)}
                >
                  Tutup
                </button>
              </div>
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
                        onClick={() =>
                          setConfirmState({
                            type: 'reset',
                            user: u,
                            title: 'Reset Kata Sandi Pengguna?',
                            message: `Kata sandi sementara akan dibuat untuk ${u.name}. Pengguna wajib mengganti sandi saat login berikutnya.`,
                            confirmLabel: 'Reset Sandi',
                            variant: 'primary',
                          })
                        }
                      >
                        Reset Sandi
                      </button>
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        className={`btn btn-sm ${u.status === ACCOUNT_STATUS.ACTIVE ? 'btn-danger' : 'btn-secondary'}`}
                        onClick={() => {
                          if (u.status === ACCOUNT_STATUS.ACTIVE) {
                            setConfirmState({
                              type: 'deactivate',
                              user: u,
                              title: 'Nonaktifkan Akun Pengguna?',
                              message: `Akun ${u.name} tidak akan bisa masuk ke sistem sampai diaktifkan kembali oleh Admin.`,
                              confirmLabel: 'Nonaktifkan',
                              variant: 'danger',
                            });
                          } else {
                            statusMutation.mutate({ id: u.id, status: ACCOUNT_STATUS.ACTIVE });
                          }
                        }}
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

      <Pagination meta={usersQuery.data?.meta} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Konfirmasi'}
        variant={confirmState?.variant || 'danger'}
        isPending={resetMutation.isPending || statusMutation.isPending}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === 'reset') {
            resetMutation.mutate({ id: confirmState.user.id, name: confirmState.user.name });
          } else if (confirmState.type === 'deactivate') {
            statusMutation.mutate({ id: confirmState.user.id, status: ACCOUNT_STATUS.INACTIVE });
          }
        }}
      />
    </div>
  );
}
