import { Link, NavLink } from 'react-router-dom';
import { KOS_PROFILE } from '@/constants/kosProfile';
import { USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';

export function PublicNavbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const loggedIn = Boolean(user) && isAuthenticated !== false;

  return (
    <header className="rk-public-header no-print">
      <div className="rk-public-header-inner">
        <Link to={ROUTES.HOME} className="rk-public-brand">
          <span className="rk-brand-title">e·kos</span>
          <span className="rk-public-brand-kos">{KOS_PROFILE.name}</span>
        </Link>

        <nav className="rk-public-nav" aria-label="Navigasi utama desktop">
          <NavLink
            to={ROUTES.HOME}
            end
            className={({ isActive }) =>
              `rk-public-nav-link ${isActive ? 'is-active' : ''}`
            }
          >
            Beranda
          </NavLink>
          <NavLink
            to={ROUTES.ROOMS}
            className={({ isActive }) =>
              `rk-public-nav-link ${isActive ? 'is-active' : ''}`
            }
          >
            Kamar
          </NavLink>
          <NavLink
            to={ROUTES.HOUSE_RULES}
            className={({ isActive }) =>
              `rk-public-nav-link ${isActive ? 'is-active' : ''}`
            }
          >
            Aturan
          </NavLink>
        </nav>

        <div className="rk-public-actions">
          {isLoading ? (
            <span className="rk-pill" aria-busy="true">
              Memuat...
            </span>
          ) : !loggedIn ? (
            <>
              <Button variant="secondary" size="sm" to={ROUTES.LOGIN}>
                Masuk
              </Button>
              <Button variant="primary" size="sm" to={ROUTES.REGISTER}>
                Daftar
              </Button>
            </>
          ) : user.role === USER_ROLE.ADMIN ? (
            <>
              <Button variant="secondary" size="sm" to={ROUTES.ADMIN_DASHBOARD}>
                Admin
              </Button>
              <NavLink
                to={ROUTES.ACCOUNT}
                className={({ isActive }) =>
                  `rk-public-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                Akun
              </NavLink>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" to={ROUTES.PORTAL_DASHBOARD}>
                Portal
              </Button>
              <NavLink
                to={ROUTES.ACCOUNT}
                className={({ isActive }) =>
                  `rk-public-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                Akun
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
