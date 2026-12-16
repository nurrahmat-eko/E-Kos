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

// Menu untuk Calon Penyewa: hanya yang relevan sebelum punya kamar.
const PROSPECT_LINKS = [
  { to: ROUTES.PORTAL_DASHBOARD, label: 'Beranda', icon: Home, end: true },
  { to: ROUTES.PORTAL_IDENTITY, label: 'Verifikasi Identitas', icon: FileCheck },
  { to: ROUTES.PORTAL_PAYMENTS, label: 'Riwayat Pembayaran', icon: CreditCard },
  { to: ROUTES.PORTAL_NOTIFICATIONS, label: 'Notifikasi', icon: Bell },
];

// Menu untuk Penyewa Aktif: layanan penghuni lengkap.
const TENANT_LINKS = [
  { to: ROUTES.PORTAL_DASHBOARD, label: 'Beranda', icon: Home, end: true },
  { to: ROUTES.PORTAL_LEASE, label: 'Masa Sewa', icon: KeyRound },
  { to: ROUTES.PORTAL_PAYMENTS, label: 'Riwayat Pembayaran', icon: CreditCard },
  { to: ROUTES.PORTAL_BILLS, label: 'Tagihan Layanan', icon: Receipt },
  { to: ROUTES.PORTAL_COMPLAINTS, label: 'Pengaduan', icon: MessageSquareWarning },
  { to: ROUTES.PORTAL_REFUNDS, label: 'Pengajuan Refund', icon: RotateCcw },
  { to: ROUTES.PORTAL_IDENTITY, label: 'Identitas', icon: FileCheck },
  { to: ROUTES.PORTAL_NOTIFICATIONS, label: 'Notifikasi', icon: Bell },
];

export function PortalLayout() {
  const { user, isActiveTenant, unreadNotificationsCount, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const roleLabel = isActiveTenant ? 'Penyewa Aktif' : 'Calon Penyewa';
  const PORTAL_LINKS = isActiveTenant ? TENANT_LINKS : PROSPECT_LINKS;

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="app-sidebar no-print">
        <div className="row-between" style={{ marginBottom: '1rem' }}>
          <Link to={ROUTES.HOME} className="brand">
            <div className="brand-mark">EK</div>
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                Portal E-Kos
              </div>
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                {roleLabel}
              </div>
            </div>
          </Link>
        </div>

        <nav className="stack-xs" style={{ flex: 1 }}>
          {PORTAL_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <span className="row" style={{ gap: '0.55rem' }}>
                  <Icon size={16} />
                  {item.label}
                </span>
                {item.to === ROUTES.PORTAL_NOTIFICATIONS && unreadNotificationsCount > 0 && (
                  <span className="badge badge-warning">{unreadNotificationsCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="stack-xs" style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{user?.name}</div>
          <div className="text-muted" style={{ fontSize: '0.72rem', marginBottom: '0.4rem' }}>
            {user?.email}
          </div>
          <Link to={ROUTES.ROOMS} className="btn btn-sm btn-outline btn-block">
            Lihat Katalog Kamar
          </Link>
          <button type="button" onClick={logout} className="btn btn-sm btn-ghost btn-block">
            <LogOut size={14} /> Keluar
          </button>
        </div>
      </aside>

      {/* Mobile 1-Row Topbar */}
      <header className="app-mobile-bar no-print">
        <div className="row" style={{ gap: '0.6rem' }}>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Menu Portal"
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            {drawerOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
          <div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.1 }}>
              Portal E-Kos
            </div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              {roleLabel}
            </div>
          </div>
        </div>

        <Link
          to={ROUTES.PORTAL_NOTIFICATIONS}
          className="mobile-menu-btn"
          aria-label="Notifikasi"
          style={{ position: 'relative' }}
        >
          <Bell size={17} />
          {unreadNotificationsCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 16,
                height: 16,
                padding: '0 4px',
                borderRadius: 999,
                background: 'var(--color-primary)',
                color: '#fff',
                fontSize: '0.65rem',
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

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="mobile-drawer app-mobile-drawer no-print">
          {PORTAL_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
          <div className="grid-2" style={{ marginTop: '0.5rem' }}>
            <Link to={ROUTES.ROOMS} onClick={() => setDrawerOpen(false)} className="btn btn-sm btn-outline btn-block">
              Katalog Kamar
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                setDrawerOpen(false);
              }}
              className="btn btn-sm btn-danger btn-block"
            >
              Keluar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="app-main">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar (4 primary tabs) */}
      <nav className="app-bottom-nav no-print" aria-label="Navigasi Bawah Portal">
        <NavLink to={ROUTES.PORTAL_DASHBOARD} end className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Home size={18} />
          <span>Beranda</span>
        </NavLink>
        {isActiveTenant ? (
          <NavLink to={ROUTES.PORTAL_LEASE} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <KeyRound size={18} />
            <span>Sewa</span>
          </NavLink>
        ) : (
          <NavLink to={ROUTES.PORTAL_IDENTITY} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <FileCheck size={18} />
            <span>Identitas</span>
          </NavLink>
        )}
        <NavLink to={ROUTES.PORTAL_PAYMENTS} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <CreditCard size={18} />
          <span>Bayar</span>
        </NavLink>
        {isActiveTenant && (
          <NavLink to={ROUTES.PORTAL_BILLS} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
            <Receipt size={18} />
            <span>Tagihan</span>
          </NavLink>
        )}
      </nav>
    </div>
  );
}
