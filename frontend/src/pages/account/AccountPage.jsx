import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';
import { formatDateWIB } from '@/utils/date.util';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog';

export function AccountPage() {
  const {
    user,
    isActiveTenant,
    identityStatus,
    activeLease,
    unreadNotificationsCount,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isAdmin = user?.role === USER_ROLE.ADMIN;
  const roleLabel = isAdmin
    ? 'Admin'
    : isActiveTenant
      ? 'Penyewa Aktif'
      : 'Calon Penyewa';

  const shortcuts = isAdmin
    ? [
        { to: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard Operasional' },
        { to: ROUTES.ADMIN_IDENTITIES, label: 'Antrean Verifikasi' },
        { to: ROUTES.ADMIN_ROOMS, label: 'Kelola Kamar & Tipe' },
        { to: ROUTES.ADMIN_REPORTS, label: 'Laporan & Ekspor' },
        { to: ROUTES.CHANGE_PASSWORD, label: 'Ganti Kata Sandi' },
      ]
    : [
        { to: ROUTES.PORTAL_IDENTITY, label: 'Verifikasi Identitas' },
        { to: ROUTES.PORTAL_LEASE, label: 'Masa Sewa' },
        {
          to: isActiveTenant ? ROUTES.PORTAL_BILLS : ROUTES.PORTAL_PAYMENTS,
          label: 'Tagihan & Riwayat',
        },
        { to: ROUTES.PORTAL_REFUNDS, label: 'Pengajuan Refund' },
        {
          to: ROUTES.PORTAL_NOTIFICATIONS,
          label: 'Notifikasi',
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : null,
        },
        { to: ROUTES.CHANGE_PASSWORD, label: 'Ganti Kata Sandi' },
      ];

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setConfirmLogout(false);
      navigate(ROUTES.HOME, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <h1 className="rk-h1">Akun saya</h1>

      <div className="rk-account-layout">
        <Card variant="dark" className="rk-card--panel">
          <div>
            <span className="rk-pill">{roleLabel}</span>
          </div>

          <div className="rk-stack-xs">
            <h2 className="rk-h2">{user?.name || 'Pengguna'}</h2>
            {user?.email && (
              <p style={{ overflowWrap: 'anywhere', opacity: 0.9 }}>
                {user.email}
              </p>
            )}
          </div>

          {!isAdmin && (
            <div className="rk-stack-sm" style={{ marginTop: 4 }}>
              <div className="rk-row">
                <span style={{ fontSize: 'var(--text-small)', opacity: 0.85 }}>
                  Status identitas
                </span>
                <StatusBadge status={identityStatus} />
              </div>

              {isActiveTenant && activeLease && (
                <div className="rk-row">
                  <span style={{ fontWeight: 600 }}>
                    Kamar {activeLease.roomNumber}
                  </span>
                  <span style={{ fontSize: 'var(--text-small)', opacity: 0.9 }}>
                    Berakhir {formatDateWIB(activeLease.endDate)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div style={{ marginTop: 8 }}>
            <Button
              variant="primary"
              block
              to={isAdmin ? ROUTES.ADMIN_DASHBOARD : ROUTES.PORTAL_DASHBOARD}
            >
              {isAdmin ? 'Buka Dashboard Admin →' : 'Buka Portal Penyewa →'}
            </Button>
          </div>
        </Card>

        <Card className="rk-card--panel">
          <h2 className="rk-h2">Pintasan akun</h2>

          <div className="rk-account-links">
            {shortcuts.map((item) => (
              <Link key={item.to} to={item.to} className="rk-account-link">
                <span>{item.label}</span>
                <span className="rk-inline">
                  {item.badge ? (
                    <span className="rk-pill rk-pill--accent tabular">
                      {item.badge}
                    </span>
                  ) : null}
                  <ChevronRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>

          <div style={{ marginTop: 8 }}>
            <Button
              variant="danger"
              block
              onClick={() => setConfirmLogout(true)}
            >
              <LogOut size={16} aria-hidden="true" /> Keluar
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari akun?"
        message="Anda perlu masuk kembali untuk mengakses portal dan data akun."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        isPending={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </>
  );
}
