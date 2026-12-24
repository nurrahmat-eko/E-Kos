import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  CreditCard,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Receipt,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

const ADMIN_GROUPS = [
  {
    title: 'Antrean Operasional',
    items: [
      { to: ROUTES.ADMIN_DASHBOARD, label: 'Ringkas', icon: LayoutDashboard, end: true },
      { to: ROUTES.ADMIN_IDENTITIES, label: 'Verifikasi Identitas', icon: ShieldCheck },
      { to: ROUTES.ADMIN_PAYMENTS, label: 'Verifikasi Pembayaran', icon: CreditCard },
      { to: ROUTES.ADMIN_REFUNDS, label: 'Antrean Refund', icon: RotateCcw },
      { to: ROUTES.ADMIN_COMPLAINTS, label: 'Pengaduan', icon: MessageSquareWarning },
    ],
  },
  {
    title: 'Kelola Properti Kos',
    items: [
      { to: ROUTES.ADMIN_ROOMS, label: 'Kamar & Tipe', icon: BedDouble },
      { to: ROUTES.ADMIN_PRICING, label: 'Harga & Diskon', icon: Tag },
      { to: ROUTES.ADMIN_HOUSE_RULES, label: 'Peraturan Kos', icon: ScrollText },
      { to: ROUTES.ADMIN_LEASES, label: 'Sewa & Manual', icon: KeyRound },
      { to: ROUTES.ADMIN_BILLS, label: 'Layanan & Tagihan', icon: Receipt },
    ],
  },
  {
    title: 'Sistem & Audit',
    items: [
      { to: ROUTES.ADMIN_USERS, label: 'Pengguna', icon: Users },
      { to: ROUTES.ADMIN_REPORTS, label: 'Laporan & Ekspor', icon: BarChart3 },
      { to: ROUTES.ADMIN_AUDIT_LOGS, label: 'Log Audit', icon: FileText },
    ],
  },
];

function getAdminPageTitle(pathname) {
  if (pathname === ROUTES.ADMIN_DASHBOARD) return 'Hari ini';
  if (
    pathname === ROUTES.ADMIN_IDENTITIES ||
    pathname === ROUTES.ADMIN_PAYMENTS ||
    pathname === ROUTES.ADMIN_REFUNDS
  ) {
    return 'Antrean';
  }
  if (pathname.startsWith('/admin/payments/') && pathname.endsWith('/receipt')) {
    return 'Bukti Bayar';
  }
  if (pathname === ROUTES.ADMIN_ROOMS) return 'Kamar';
  if (pathname === ROUTES.ADMIN_PRICING) return 'Harga & Diskon';
  if (pathname === ROUTES.ADMIN_REPORTS) return 'Laporan';
  if (pathname === ROUTES.ADMIN_LEASES) return 'Sewa';
  if (pathname === ROUTES.ADMIN_BILLS) return 'Tagihan';
  if (pathname === ROUTES.ADMIN_COMPLAINTS) return 'Pengaduan';
  if (pathname === ROUTES.ADMIN_USERS) return 'Pengguna';
  if (pathname === ROUTES.ADMIN_AUDIT_LOGS) return 'Log Audit';
  if (pathname === ROUTES.ADMIN_HOUSE_RULES) return 'Peraturan Kos';
  return 'Admin';
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const pageTitle = getAdminPageTitle(pathname);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const isVerifyTab = [
    ROUTES.ADMIN_IDENTITIES,
    ROUTES.ADMIN_PAYMENTS,
    ROUTES.ADMIN_REFUNDS,
  ].includes(pathname);
  const isRoomsTab = [ROUTES.ADMIN_ROOMS, ROUTES.ADMIN_PRICING].includes(pathname);
  const isHomeTab = pathname === ROUTES.ADMIN_DASHBOARD;
  const isMenuTab = menuOpen || (!isHomeTab && !isVerifyTab && !isRoomsTab);

  return (
    <div className="rk-app-shell">
      {/* Sidebar Desktop (>=1024px) */}
      <aside className="rk-sidebar no-print">
        <div className="rk-sidebar-brand">
          <Link to={ROUTES.ADMIN_DASHBOARD} className="rk-brand-title">
            e·kos
          </Link>
          <div>
            <span className="rk-pill">Pengelola · WIB</span>
          </div>
        </div>

        <nav className="rk-sidebar-nav" aria-label="Menu Admin">
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title} className="rk-stack-xs">
              <div className="rk-sidebar-group-title">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `rk-sidebar-link ${isActive ? 'is-active' : ''}`}
                  >
                    <span className="rk-sidebar-link-main">
                      <Icon size={16} aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="rk-sidebar-footer">
          <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{user?.name}</div>
          <Button variant="secondary" size="sm" block to={ROUTES.HOME}>
            Lihat Situs Publik
          </Button>
          <Button variant="ghost" size="sm" block onClick={logout}>
            <LogOut size={15} aria-hidden="true" /> Keluar
          </Button>
        </div>
      </aside>

      {/* Konten Utama */}
      <div className="rk-app-main rk-app-main--wide">
        <header className="rk-page-header no-print">
          <h1>{pageTitle}</h1>
          <div className="rk-header-actions">
            <span className="rk-pill">Admin</span>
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
        <nav className="rk-bottom-nav" aria-label="Navigasi bawah admin">
          <Link
            to={ROUTES.ADMIN_DASHBOARD}
            aria-current={isHomeTab && !menuOpen ? 'page' : undefined}
            className={`rk-bottom-nav-item ${isHomeTab && !menuOpen ? 'is-active' : ''}`}
          >
            Ringkas
          </Link>
          <Link
            to={ROUTES.ADMIN_IDENTITIES}
            aria-current={isVerifyTab && !menuOpen ? 'page' : undefined}
            className={`rk-bottom-nav-item ${isVerifyTab && !menuOpen ? 'is-active' : ''}`}
          >
            Verifikasi
          </Link>
          <Link
            to={ROUTES.ADMIN_ROOMS}
            aria-current={isRoomsTab && !menuOpen ? 'page' : undefined}
            className={`rk-bottom-nav-item ${isRoomsTab && !menuOpen ? 'is-active' : ''}`}
          >
            Kamar
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="rk-admin-menu-sheet"
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`rk-bottom-nav-item ${isMenuTab ? 'is-active' : ''}`}
            style={{ border: 0, background: isMenuTab ? undefined : 'transparent', cursor: 'pointer' }}
          >
            Menu
          </button>
        </nav>
      </div>

      {/* Panel A-Menu */}
      {menuOpen && (
        <div
          className="rk-account-backdrop no-print"
          role="presentation"
          onClick={() => setMenuOpen(false)}
        >
          <div
            id="rk-admin-menu-sheet"
            className="rk-account-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-admin-menu-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="rk-row">
              <h2 id="rk-admin-menu-title" className="rk-h2" style={{ fontSize: '1.5rem' }}>
                Menu
              </h2>
              <button
                type="button"
                className="rk-icon-btn"
                aria-label="Tutup menu admin"
                onClick={() => setMenuOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="rk-stack-sm">
              <strong>Operasional</strong>
              <div className="rk-grid-2">
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_COMPLAINTS} onClick={() => setMenuOpen(false)}>
                  Pengaduan
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_REFUNDS} onClick={() => setMenuOpen(false)}>
                  Refund
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_BILLS} onClick={() => setMenuOpen(false)}>
                  Tagihan
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_LEASES} onClick={() => setMenuOpen(false)}>
                  Sewa
                </Button>
              </div>
            </div>

            <div className="rk-stack-sm">
              <strong>Kelola kos</strong>
              <div className="rk-grid-2">
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_PRICING} onClick={() => setMenuOpen(false)}>
                  Harga & Diskon
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_HOUSE_RULES} onClick={() => setMenuOpen(false)}>
                  Peraturan
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_USERS} onClick={() => setMenuOpen(false)}>
                  Pengguna
                </Button>
                <Button variant="secondary" size="sm" block to={ROUTES.ADMIN_AUDIT_LOGS} onClick={() => setMenuOpen(false)}>
                  Log audit
                </Button>
              </div>
            </div>

            <Card className="rk-card--panel" style={{ background: 'var(--color-bg)' }}>
              <strong>Laporan</strong>
              <p className="text-muted">Filter tanggal dan ekspor CSV atau PDF.</p>
              <Button variant="primary" size="sm" block to={ROUTES.ADMIN_REPORTS} onClick={() => setMenuOpen(false)}>
                Buka Laporan & Ekspor
              </Button>
            </Card>

            <div className="rk-grid-2">
              <Button variant="secondary" size="sm" block to={ROUTES.HOME} onClick={() => setMenuOpen(false)}>
                Situs Publik
              </Button>
              <Button
                variant="danger"
                size="sm"
                block
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                }}
              >
                <LogOut size={15} aria-hidden="true" /> Keluar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
