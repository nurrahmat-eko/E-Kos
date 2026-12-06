import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { USER_ROLE } from '@/constants/enums';
import { DEMO_KOS_PROFILE } from '@/services/demoData';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const portalTarget =
    user?.role === USER_ROLE.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.PORTAL_DASHBOARD;

  const closeMenu = () => setMenuOpen(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="pub-header no-print">
        <div className="container pub-header-inner">
          <Link to={ROUTES.HOME} className="brand" onClick={closeMenu}>
            <div className="brand-mark">EK</div>
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.1 }}>
                E-Kos
              </div>
              <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                Hunian Nyaman Terkelola
              </div>
            </div>
          </Link>

          <nav className="pub-nav-desktop" aria-label="Navigasi Publik">
            <NavLink to={ROUTES.HOME} end className={({ isActive }) => `nav-pill ${isActive ? 'active' : ''}`}>
              Beranda
            </NavLink>
            <NavLink to={ROUTES.ROOMS} className={({ isActive }) => `nav-pill ${isActive ? 'active' : ''}`}>
              Katalog Kamar
            </NavLink>
            <NavLink to={ROUTES.HOUSE_RULES} className={({ isActive }) => `nav-pill ${isActive ? 'active' : ''}`}>
              Peraturan Kos
            </NavLink>
          </nav>

          <div className="pub-actions-desktop">
            {user ? (
              <>
                <Link to={portalTarget} className="btn btn-sm btn-primary">
                  {user.role === USER_ROLE.ADMIN ? 'Portal Admin' : 'Portal Saya'}
                </Link>
                <button type="button" onClick={logout} className="btn btn-sm btn-outline">
                  Keluar
                </button>
              </>
            ) : (
              <>
                <Link to={ROUTES.LOGIN} className="btn btn-sm btn-outline">
                  Masuk
                </Link>
                <Link to={ROUTES.REGISTER} className="btn btn-sm btn-primary">
                  Daftar
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <NavLink
              to={ROUTES.HOME}
              end
              onClick={closeMenu}
              className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
            >
              Beranda
            </NavLink>
            <NavLink
              to={ROUTES.ROOMS}
              onClick={closeMenu}
              className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
            >
              Katalog Kamar
            </NavLink>
            <NavLink
              to={ROUTES.HOUSE_RULES}
              onClick={closeMenu}
              className={({ isActive }) => `mobile-drawer-link ${isActive ? 'active' : ''}`}
            >
              Peraturan Kos
            </NavLink>

            <div className="grid-2" style={{ marginTop: '0.5rem' }}>
              {user ? (
                <>
                  <Link to={portalTarget} onClick={closeMenu} className="btn btn-sm btn-primary btn-block">
                    {user.role === USER_ROLE.ADMIN ? 'Portal Admin' : 'Portal Saya'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      closeMenu();
                    }}
                    className="btn btn-sm btn-outline btn-block"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link to={ROUTES.LOGIN} onClick={closeMenu} className="btn btn-sm btn-outline btn-block">
                    Masuk
                  </Link>
                  <Link to={ROUTES.REGISTER} onClick={closeMenu} className="btn btn-sm btn-primary btn-block">
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="pub-footer no-print">
        <div className="container row-between">
          <div className="stack-xs">
            <strong className="font-display" style={{ color: 'var(--color-text)', fontSize: '1rem' }}>
              {DEMO_KOS_PROFILE.name}
            </strong>
            <span>{DEMO_KOS_PROFILE.address}</span>
          </div>
          <div className="stack-xs" style={{ textAlign: 'left' }}>
            <span>Kontak Pengelola: {DEMO_KOS_PROFILE.contactPhone}</span>
            <span>Zona Waktu Sistem: WIB (UTC+7) · Mata Uang: Rupiah (IDR)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
