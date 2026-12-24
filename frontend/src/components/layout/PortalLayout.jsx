import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Bell,
  CreditCard,
  FileCheck,
  Home,
  KeyRound,
  LogOut,
  Menu,
  MessageSquareWarning,
  Receipt,
  RotateCcw,
  X,
} from 'lucide-react';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';

const PORTAL_LINKS = [
  { to: ROUTES.PORTAL_DASHBOARD, label: 'Ringkasan', icon: Home, end: true },
  { to: ROUTES.PORTAL_IDENTITY, label: 'Verifikasi Identitas', icon: FileCheck },
  { to: ROUTES.PORTAL_LEASE, label: 'Masa Sewa', icon: KeyRound },
  { to: ROUTES.PORTAL_PAYMENTS, label: 'Transaksi & Bukti', icon: CreditCard },
  { to: ROUTES.PORTAL_REFUNDS, label: 'Pengajuan Refund', icon: RotateCcw },
  { to: ROUTES.PORTAL_BILLS, label: 'Tagihan Layanan', icon: Receipt },
  { to: ROUTES.PORTAL_COMPLAINTS, label: 'Pengaduan', icon: MessageSquareWarning },
  { to: ROUTES.PORTAL_NOTIFICATIONS, label: 'Notifikasi', icon: Bell },
];

export function PortalLayout() {
  const { user, isActiveTenant, unreadNotificationsCount, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const roleLabel = isActiveTenant ? 'Penyewa Aktif' : 'Calon Penyewa';

  return (
    <div className="app-shell">
      {/* Desktop Sidebar (>=1024px) */}
      <aside className="app-sidebar no-print">
        <div className="row-between" style={{ marginBottom: '1rem' }}>
          <Link to={ROUTES.HOME} className="brand">
            <div className="brand-mark">ek</div>
            <div>
              <div className="rk-brand-title" style={{ fontSize: '1.15rem' }}>
                e·kos
              </div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                {roleLabel}
              </div>
            </div>
          </Link>
        </div>

        <nav className="stack-xs" style={{ flex: 1 }} aria-label="Menu Portal">
          {PORTAL_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span className="row" style={{ gap: '0.55rem', flexWrap: 'nowrap' }}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                </span>
                {item.to === ROUTES.PORTAL_NOTIFICATIONS && unreadNotificationsCount > 0 && (
                  <span className="badge badge-warning">{unreadNotificationsCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div
          className="stack-xs"
          style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border-subtle)' }}
        >
          <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name}</div>
          <div
            className="text-muted"
            style={{ fontSize: '0.75rem', marginBottom: '0.4rem', overflowWrap: 'anywhere' }}
          >
            {user?.email}
          </div>
          <Button variant="secondary" size="sm" block to={ROUTES.ROOMS}>
            Lihat Katalog Kamar
          </Button>
          <Button variant="ghost" size="sm" block onClick={logout}>
            <LogOut size={14} /> Keluar
          </Button>
        </div>
      </aside>

      {/* Mobile & Tablet 1-Row Topbar (<1024px) */}
      <header className="app-mobile-bar no-print">
        <div className="row" style={{ gap: '0.6rem', flexWrap: 'nowrap' }}>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={drawerOpen ? 'Tutup menu portal' : 'Buka menu portal'}
            aria-expanded={drawerOpen}
            aria-controls="portal-mobile-drawer"
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            {drawerOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div>
            <div className="rk-brand-title" style={{ fontSize: '1.08rem', lineHeight: 1.05 }}>
              e·kos
            </div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
              {roleLabel}
            </div>
          </div>
        </div>

        <Link
          to={ROUTES.PORTAL_NOTIFICATIONS}
          className="mobile-menu-btn"
          aria-label={
            unreadNotificationsCount > 0
              ? `Notifikasi (${unreadNotificationsCount} belum dibaca)`
              : 'Notifikasi'
          }
          style={{ position: 'relative' }}
        >
          <Bell size={18} />
          {unreadNotificationsCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 18,
                height: 18,
                padding: '0 4px',
                borderRadius: 999,
                background: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
                fontSize: '0.68rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {unreadNotificationsCount}
            </span>
          )}
        </Link>
      </header>

      {/* Mobile & Tablet Drawer (<1024px) */}
      {drawerOpen && (
        <div id="portal-mobile-drawer" className="mobile-drawer app-mobile-drawer no-print">
          {PORTAL_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
              {item.to === ROUTES.PORTAL_NOTIFICATIONS && unreadNotificationsCount > 0
                ? ` (${unreadNotificationsCount})`
                : ''}
            </NavLink>
          ))}
          <div className="grid-2" style={{ marginTop: '0.5rem' }}>
            <Button
              variant="secondary"
              size="sm"
              block
              to={ROUTES.ROOMS}
              onClick={() => setDrawerOpen(false)}
            >
              Katalog Kamar
            </Button>
            <Button
              variant="danger"
              size="sm"
              block
              onClick={() => {
                logout();
                setDrawerOpen(false);
              }}
            >
              Keluar
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="app-main">
        <Outlet />
      </main>

      {/* Mobile & Tablet Bottom Navigation Bar (4 primary tabs) */}
      <nav className="app-bottom-nav no-print" aria-label="Navigasi bawah portal">
        <NavLink
          to={ROUTES.PORTAL_DASHBOARD}
          end
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <Home size={18} />
          <span>Beranda</span>
        </NavLink>
        <NavLink
          to={ROUTES.PORTAL_LEASE}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <KeyRound size={18} />
          <span>Sewa</span>
        </NavLink>
        <NavLink
          to={ROUTES.PORTAL_PAYMENTS}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <CreditCard size={18} />
          <span>Bayar</span>
        </NavLink>
        <NavLink
          to={ROUTES.PORTAL_BILLS}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <Receipt size={18} />
          <span>Tagihan</span>
        </NavLink>
      </nav>
    </div>
  );
}
