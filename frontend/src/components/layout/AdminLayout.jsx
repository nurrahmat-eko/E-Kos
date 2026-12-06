import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  ClipboardCheck,
  CreditCard,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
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

const ADMIN_GROUPS = [
  {
    title: 'Antrean Operasional',
    items: [
      { to: ROUTES.ADMIN_DASHBOARD, label: 'Dashboard', icon: LayoutDashboard, end: true },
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
      { to: ROUTES.ADMIN_LEASES, label: 'Sewa & Sewa Manual', icon: KeyRound },
      { to: ROUTES.ADMIN_BILLS, label: 'Layanan & Tagihan', icon: Receipt },
    ],
  },
  {
    title: 'Sistem & Audit',
    items: [
      { to: ROUTES.ADMIN_USERS, label: 'Kelola Pengguna', icon: Users },
      { to: ROUTES.ADMIN_REPORTS, label: 'Laporan & Ekspor', icon: BarChart3 },
      { to: ROUTES.ADMIN_AUDIT_LOGS, label: 'Audit Log', icon: FileText },
    ],
  },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="app-sidebar no-print">
        <Link to={ROUTES.ADMIN_DASHBOARD} className="brand" style={{ marginBottom: '0.75rem' }}>
          <div className="brand-mark admin">AD</div>
          <div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.95rem' }}>
              Admin E-Kos
            </div>
            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
              Pengelola · WIB (UTC+7)
            </div>
          </div>
        </Link>

        <nav style={{ flex: 1 }}>
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="sidebar-group-title">{group.title}</div>
              <div className="stack-xs">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) => `sidebar-link admin ${isActive ? 'active' : ''}`}
                    >
                      <span className="row" style={{ gap: '0.55rem' }}>
                        <Icon size={15} />
                        {item.label}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="stack-xs" style={{ paddingTop: '0.9rem', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>{user?.name}</div>
          <Link to={ROUTES.HOME} className="btn btn-sm btn-outline btn-block">
            Lihat Situs Publik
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
            aria-label="Menu Admin"
            onClick={() => setDrawerOpen((prev) => !prev)}
          >
            {drawerOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
          <div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.1 }}>
              Admin E-Kos
            </div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              Operasional · WIB
            </div>
          </div>
        </div>

        <Link to={ROUTES.ADMIN_PAYMENTS} className="badge badge-warning">
          <ClipboardCheck size={12} /> Antrean
        </Link>
      </header>

      {/* Mobile Drawer (all 13 admin links neatly grouped) */}
      {drawerOpen && (
        <div className="mobile-drawer app-mobile-drawer no-print" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title} className="stack-xs" style={{ marginBottom: '0.4rem' }}>
              <div className="sidebar-group-title" style={{ paddingLeft: '0.5rem' }}>
                {group.title}
              </div>
              {group.items.map((item) => (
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
            </div>
          ))}
          <div className="grid-2" style={{ marginTop: '0.5rem' }}>
            <Link to={ROUTES.HOME} onClick={() => setDrawerOpen(false)} className="btn btn-sm btn-outline btn-block">
              Situs Publik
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

      {/* Mobile Bottom Navigation Bar (4 primary admin tabs) */}
      <nav className="app-bottom-nav no-print" aria-label="Navigasi Bawah Admin">
        <NavLink to={ROUTES.ADMIN_DASHBOARD} end className={({ isActive }) => `bottom-nav-item admin ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={18} />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to={ROUTES.ADMIN_IDENTITIES} className={({ isActive }) => `bottom-nav-item admin ${isActive ? 'active' : ''}`}>
          <ShieldCheck size={18} />
          <span>Identitas</span>
        </NavLink>
        <NavLink to={ROUTES.ADMIN_PAYMENTS} className={({ isActive }) => `bottom-nav-item admin ${isActive ? 'active' : ''}`}>
          <CreditCard size={18} />
          <span>Bayar</span>
        </NavLink>
        <NavLink to={ROUTES.ADMIN_LEASES} className={({ isActive }) => `bottom-nav-item admin ${isActive ? 'active' : ''}`}>
          <KeyRound size={18} />
          <span>Sewa</span>
        </NavLink>
      </nav>
    </div>
  );
}
