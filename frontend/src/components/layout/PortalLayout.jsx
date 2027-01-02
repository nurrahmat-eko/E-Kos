import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  FileCheck,
  Home,
  KeyRound,
  LogOut,
  MessageSquareWarning,
  Receipt,
  RefreshCw,
  RotateCcw,
  User,
  X,
} from 'lucide-react';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';

function getFirstName(name) {
  const cleaned = String(name || '').trim();
  if (!cleaned) return 'Pengguna';
  return cleaned.split(/\s+/)[0];
}

function getPortalPageTitle(pathname, userName) {
  if (pathname === ROUTES.PORTAL_DASHBOARD) return `Halo, ${getFirstName(userName)}`;
  if (pathname === ROUTES.PORTAL_LEASE) return 'Sewaku';
  if (pathname === ROUTES.PORTAL_RENEWAL) return 'Perpanjang';
  if (pathname === ROUTES.PORTAL_BILLS || pathname === ROUTES.PORTAL_PAYMENTS) return 'Tagihan';
  if (pathname.startsWith('/portal/payments/') && pathname.endsWith('/receipt')) {
    return 'Bukti Bayar';
  }
  if (pathname === ROUTES.PORTAL_COMPLAINTS) return 'Lapor';
  if (pathname === ROUTES.PORTAL_NOTIFICATIONS) return 'Notifikasi';
  if (pathname === ROUTES.PORTAL_REFUNDS) return 'Refund';
  if (pathname === ROUTES.PORTAL_IDENTITY) return 'Identitas';
  if (pathname.startsWith('/portal/checkout/')) return 'Sewa Kamar';
  return 'Portal';
}

function isPathMatch(pathname, targets = []) {
  return targets.some((target) => {
    if (target === ROUTES.PORTAL_DASHBOARD) return pathname === target;
    return pathname === target || pathname.startsWith(`${target}/`);
  });
}

export function PortalLayout() {
  const { user, isActiveTenant, unreadNotificationsCount, logout } = useAuth();
  const { pathname } = useLocation();
  const [accountOpen, setAccountOpen] = useState(false);

  const roleLabel = isActiveTenant ? 'Penyewa Aktif' : 'Calon Penyewa';
  const pageTitle = getPortalPageTitle(pathname, user?.name);

  useEffect(() => {
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [accountOpen]);

  const sidebarLinks = isActiveTenant
    ? [
        { to: ROUTES.PORTAL_DASHBOARD, label: 'Beranda', icon: Home, end: true },
        { to: ROUTES.PORTAL_LEASE, label: 'Sewa', icon: KeyRound, end: true },
        { to: ROUTES.PORTAL_RENEWAL, label: 'Perpanjang Sewa', icon: RefreshCw },
        {
          to: ROUTES.PORTAL_BILLS,
          label: 'Tagihan & Riwayat',
          icon: Receipt,
          match: [ROUTES.PORTAL_BILLS, ROUTES.PORTAL_PAYMENTS],
        },
        { to: ROUTES.PORTAL_COMPLAINTS, label: 'Lapor', icon: MessageSquareWarning },
        { to: ROUTES.PORTAL_IDENTITY, label: 'Identitas', icon: FileCheck },
        { to: ROUTES.PORTAL_REFUNDS, label: 'Refund', icon: RotateCcw },
        {
          to: ROUTES.PORTAL_NOTIFICATIONS,
          label: 'Notifikasi',
          icon: Bell,
          badge: unreadNotificationsCount,
        },
      ]
    : [
        { to: ROUTES.PORTAL_DASHBOARD, label: 'Beranda', icon: Home, end: true },
        { to: ROUTES.PORTAL_IDENTITY, label: 'Identitas', icon: FileCheck },
        {
          to: ROUTES.PORTAL_PAYMENTS,
          label: 'Tagihan & Riwayat',
          icon: Receipt,
          match: [ROUTES.PORTAL_PAYMENTS, ROUTES.PORTAL_BILLS],
        },
        { to: ROUTES.PORTAL_LEASE, label: 'Sewa', icon: KeyRound },
        { to: ROUTES.PORTAL_REFUNDS, label: 'Refund', icon: RotateCcw },
        {
          to: ROUTES.PORTAL_NOTIFICATIONS,
          label: 'Notifikasi',
          icon: Bell,
          badge: unreadNotificationsCount,
        },
      ];

  const bottomNavItems = isActiveTenant
    ? [
        {
          to: ROUTES.PORTAL_DASHBOARD,
          label: 'Beranda',
          active: pathname === ROUTES.PORTAL_DASHBOARD,
        },
        {
          to: ROUTES.PORTAL_LEASE,
          label: 'Sewa',
          active: isPathMatch(pathname, [ROUTES.PORTAL_LEASE]),
        },
        {
          to: ROUTES.PORTAL_BILLS,
          label: 'Tagihan',
          active: isPathMatch(pathname, [ROUTES.PORTAL_BILLS, ROUTES.PORTAL_PAYMENTS]),
        },
        {
          to: ROUTES.PORTAL_COMPLAINTS,
          label: 'Lapor',
          active: isPathMatch(pathname, [ROUTES.PORTAL_COMPLAINTS]),
        },
      ]
    : [
        {
          to: ROUTES.PORTAL_DASHBOARD,
          label: 'Beranda',
          active: pathname === ROUTES.PORTAL_DASHBOARD,
        },
        {
          to: ROUTES.PORTAL_IDENTITY,
          label: 'Identitas',
          active: isPathMatch(pathname, [ROUTES.PORTAL_IDENTITY]),
        },
        {
          to: ROUTES.PORTAL_PAYMENTS,
          label: 'Transaksi',
          active: isPathMatch(pathname, [ROUTES.PORTAL_PAYMENTS, ROUTES.PORTAL_BILLS]),
        },
        {
          to: ROUTES.PORTAL_LEASE,
          label: 'Sewa',
          active: isPathMatch(pathname, [ROUTES.PORTAL_LEASE, '/portal/checkout']),
        },
      ];

  const accountLinks = isActiveTenant
    ? [
        { to: ROUTES.ACCOUNT, label: 'Ringkasan Akun' },
        { to: ROUTES.PORTAL_IDENTITY, label: 'Verifikasi Identitas' },
        { to: ROUTES.PORTAL_PAYMENTS, label: 'Riwayat Pembayaran' },
        { to: ROUTES.PORTAL_REFUNDS, label: 'Pengajuan Refund' },
        { to: ROUTES.ROOMS, label: 'Lihat Katalog Kamar' },
        { to: ROUTES.HOUSE_RULES, label: 'Peraturan Kos' },
      ]
    : [
        { to: ROUTES.ACCOUNT, label: 'Ringkasan Akun' },
        { to: ROUTES.PORTAL_IDENTITY, label: 'Verifikasi Identitas' },
        { to: ROUTES.PORTAL_LEASE, label: 'Riwayat Sewa' },
        { to: ROUTES.PORTAL_PAYMENTS, label: 'Riwayat Pembayaran' },
        { to: ROUTES.PORTAL_REFUNDS, label: 'Pengajuan Refund' },
        { to: ROUTES.ROOMS, label: 'Lihat Katalog Kamar' },
        { to: ROUTES.HOUSE_RULES, label: 'Peraturan Kos' },
      ];

  return (
    <div className="rk-app-shell">
      {/* Sidebar Desktop (>=1024px) */}
      <aside className="rk-sidebar no-print">
        <div className="rk-sidebar-brand">
          <Link to={ROUTES.HOME} className="rk-brand-title">
            e·kos
          </Link>
          <div>
            <span className="rk-pill">{roleLabel}</span>
          </div>
        </div>

        <nav className="rk-sidebar-nav" aria-label="Menu Portal">
          {sidebarLinks.map((item) => {
            const Icon = item.icon;
            const customActive = item.match ? isPathMatch(pathname, item.match) : null;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rk-sidebar-link ${(customActive ?? isActive) ? 'is-active' : ''}`
                }
              >
                <span className="rk-sidebar-link-main">
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className="rk-pill rk-pill--accent">{item.badge}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="rk-sidebar-footer">
          <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.name}</div>
          <div
            className="text-muted"
            style={{ fontSize: '0.75rem', overflowWrap: 'anywhere' }}
          >
            {user?.email}
          </div>
          <Button variant="secondary" size="sm" block to={ROUTES.ROOMS}>
            Lihat Kamar
          </Button>
          <Button variant="ghost" size="sm" block onClick={logout}>
            <LogOut size={15} aria-hidden="true" /> Keluar
          </Button>
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="rk-app-main">
        <header className="rk-page-header no-print">
          <h1>{pageTitle}</h1>

          <div className="rk-header-actions">
            <Link
              to={ROUTES.PORTAL_NOTIFICATIONS}
              className={`rk-header-pill ${
                unreadNotificationsCount > 0 ? 'rk-header-pill--unread' : ''
              }`}
              aria-label={
                unreadNotificationsCount > 0
                  ? `Notifikasi (${unreadNotificationsCount} belum dibaca)`
                  : 'Notifikasi'
              }
            >
              <Bell size={15} aria-hidden="true" />
              <span className="tabular">{unreadNotificationsCount}</span>
            </Link>

            <button
              type="button"
              className="rk-icon-btn"
              aria-label="Menu akun"
              aria-expanded={accountOpen}
              aria-controls="rk-portal-account-sheet"
              onClick={() => setAccountOpen(true)}
            >
              <User size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="rk-icon-btn rk-icon-btn--desktop-hidden"
              aria-label="Keluar"
              onClick={logout}
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          <Outlet />
        </main>
      </div>

      {/* Menu Bawah Ponsel (<1024px) */}
      <div className="rk-app-nav-wrap no-print">
        <nav className="rk-bottom-nav" aria-label="Navigasi bawah portal">
          {bottomNavItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={item.active ? 'page' : undefined}
              className={`rk-bottom-nav-item ${item.active ? 'is-active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Panel Akun */}
      {accountOpen && (
        <div
          className="rk-account-backdrop no-print"
          role="presentation"
          onClick={() => setAccountOpen(false)}
        >
          <div
            id="rk-portal-account-sheet"
            className="rk-account-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-account-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rk-row">
              <div style={{ minWidth: 0 }}>
                <h2 id="rk-account-sheet-title" className="rk-h2">
                  {user?.name || 'Akun Saya'}
                </h2>
                <p
                  className="text-muted"
                  style={{ fontSize: '0.8125rem', overflowWrap: 'anywhere' }}
                >
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                className="rk-icon-btn"
                aria-label="Tutup menu akun"
                onClick={() => setAccountOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div>
              <span className="rk-pill">{roleLabel}</span>
            </div>

            <div className="rk-account-links">
              {accountLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="rk-account-link"
                  onClick={() => setAccountOpen(false)}
                >
                  <span>{link.label}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </div>

            <Button
              variant="danger"
              block
              onClick={() => {
                setAccountOpen(false);
                logout();
              }}
            >
              <LogOut size={16} aria-hidden="true" /> Keluar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
