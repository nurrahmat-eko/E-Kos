import { Link, NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';

export function BottomNav() {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();

  const isAuthPage = pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER;
  const isAccountPage = pathname === ROUTES.ACCOUNT;

  // Saat belum login (atau masih memuat sesi), arahkan ke /login dengan label jelas "Masuk".
  // Saat sudah login, arahkan ke halaman dedikasi /account dengan label "Akun".
  const accountItem = user
    ? { to: ROUTES.ACCOUNT, label: 'Akun', forceActive: isAccountPage }
    : {
        to: isLoading ? pathname : ROUTES.LOGIN,
        label: 'Masuk',
        forceActive: isAuthPage,
        suppressActive: Boolean(isLoading) && !isAuthPage,
      };

  const items = [
    { to: ROUTES.HOME, label: 'Beranda', end: true },
    { to: ROUTES.ROOMS, label: 'Kamar' },
    { to: ROUTES.HOUSE_RULES, label: 'Aturan' },
    accountItem,
  ];

  return (
    <div className="rk-bottom-nav-wrap no-print">
      <nav className="rk-bottom-nav" aria-label="Navigasi utama">
        {items.map((item) =>
          item.forceActive ? (
            <Link
              key={item.label}
              to={item.to}
              aria-current="page"
              className="rk-bottom-nav-item is-active"
            >
              {item.label}
            </Link>
          ) : item.suppressActive ? (
            <Link
              key={item.label}
              to={item.to}
              aria-busy="true"
              className="rk-bottom-nav-item"
            >
              {item.label}
            </Link>
          ) : (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rk-bottom-nav-item ${isActive ? 'is-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          )
        )}
      </nav>
    </div>
  );
}
