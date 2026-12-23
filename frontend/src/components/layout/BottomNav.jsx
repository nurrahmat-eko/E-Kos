import { Link, NavLink, useLocation } from 'react-router-dom';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { USER_ROLE } from '@/constants/enums';

export function BottomNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const accountPath = !user
    ? ROUTES.LOGIN
    : user.role === USER_ROLE.ADMIN
      ? ROUTES.ADMIN_DASHBOARD
      : ROUTES.PORTAL_DASHBOARD;

  const isAuthActive =
    !user && (pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER);

  const items = [
    { to: ROUTES.HOME, label: 'Beranda', end: true },
    { to: ROUTES.ROOMS, label: 'Kamar' },
    { to: ROUTES.HOUSE_RULES, label: 'Aturan' },
    { to: accountPath, label: 'Akun', forceActive: isAuthActive },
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
