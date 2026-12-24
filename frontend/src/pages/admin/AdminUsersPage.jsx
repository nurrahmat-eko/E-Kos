import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listAdminUsers,
  resetUserPassword,
  updateUserStatus,
} from '@/features/users/users.api';
import { ACCOUNT_STATUS, USER_ROLE } from '@/constants/enums';
import { useDebounce } from '@/hooks/useDebounce';
import { extractApiError } from '@/utils/error.util';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';
import { Skeleton } from '@/components/feedback/Skeleton';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';

export function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);
  const [copied, setCopied] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const queryParams = {
    page,
    limit: 20,
    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
    ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
    ...(roleFilter !== 'ALL' ? { role: roleFilter } : {}),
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
          <h1 className="rk-h2" style={{ fontSize: '1.55rem' }}>
            Kelola Akun Pengguna
          </h1>
          <p className="text-muted">
            Reset kata sandi menghasilkan sandi sementara yang hanya tampil satu kali dan wajib diganti saat login berikutnya.
          </p>
        </div>

        <div className="row" style={{ width: '100%', maxWidth: 480, gap: 8 }}>
          <input
            type="search"
            className="input"
            style={{ flex: 2, minWidth: 160 }}
            aria-label="Cari pengguna"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="select"
            style={{ flex: 1, minWidth: 115 }}
            aria-label="Filter peran"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Semua Peran</option>
            <option value={USER_ROLE.USER}>Pengguna</option>
            <option value={USER_ROLE.ADMIN}>Admin</option>
          </select>
          <select
            className="select"
            style={{ flex: 1, minWidth: 115 }}
            aria-label="Filter status akun"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">Semua Status</option>
            <option value={ACCOUNT_STATUS.ACTIVE}>Aktif</option>
            <option value={ACCOUNT_STATUS.INACTIVE}>Nonaktif</option>
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger" role="alert">
          {errorMsg}
        </div>
      )}

      {tempPasswordInfo && (
        <div className="alert alert-warning" role="status">
          <div className="stack-xs" style={{ width: '100%' }}>
            <strong>Kata Sandi Sementara untuk {tempPasswordInfo.userName} (Tampil Satu Kali!)</strong>
            <Card compact style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-mono" style={{ fontWeight: 700, fontSize: '1rem' }}>
                {tempPasswordInfo.password}
              </span>
              <div className="row" style={{ gap: 6 }}>
                <Button variant="primary" size="sm" onClick={handleCopyPassword}>
                  {copied ? 'Tersalin' : 'Salin Sandi'}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setTempPasswordInfo(null)}>
                  Tutup
                </Button>
              </div>
            </Card>
            <span style={{ fontSize: '0.78rem' }}>
              Simpan atau berikan kata sandi ini sekarang. Setelah ditutup, sandi tidak dapat dilihat kembali.
            </span>
          </div>
        </div>
      )}

      {usersQuery.isLoading ? (
        <Skeleton rows={3} mediaHeight={80} />
      ) : usersQuery.isError ? (
        <ErrorState
          message={extractApiError(usersQuery.error).message}
          onRetry={() => usersQuery.refetch()}
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="Pengguna tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau filter status."
        />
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
                    {u.role === USER_ROLE.ADMIN
                      ? 'Admin'
                      : u.hasActiveLease
                        ? 'Penyewa Aktif'
                        : 'Calon Penyewa'}
                  </td>
                  <td><StatusBadge status={u.identityStatus} /></td>
                  <td><StatusBadge status={u.status} /></td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={resetMutation.isPending}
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
                      </Button>
                      <Button
                        variant={u.status === ACCOUNT_STATUS.ACTIVE ? 'danger' : 'selected'}
                        size="sm"
                        disabled={statusMutation.isPending}
                        onClick={() => {
                          if (u.status === ACCOUNT_STATUS.ACTIVE) {
                            setConfirmState({
                              type: 'deactivate',
                              user: u,
                              title: 'Nonaktifkan Akun Pengguna?',
                              message: `Akun ${u.name} tidak akan bisa masuk ke sistem sampai diaktifkan kembali oleh pengelola.`,
                              confirmLabel: 'Nonaktifkan',
                              variant: 'danger',
                            });
                          } else {
                            statusMutation.mutate({ id: u.id, status: ACCOUNT_STATUS.ACTIVE });
                          }
                        }}
                      >
                        {u.status === ACCOUNT_STATUS.ACTIVE ? 'Nonaktifkan' : 'Aktifkan'}
                      </Button>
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
