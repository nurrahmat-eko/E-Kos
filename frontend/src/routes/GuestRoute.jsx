import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';
import { USER_ROLE } from '@/constants/enums';

export function GuestRoute() {
  const { user, isAuthenticated, mustChangePassword, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Memuat sesi Anda...
        </div>
      </div>
    );
  }

  if (mustChangePassword) {
    return <Navigate to={ROUTES.CHANGE_PASSWORD} replace />;
  }

  if (isAuthenticated && user) {
    const target =
      user.role === USER_ROLE.ADMIN
        ? ROUTES.ADMIN_DASHBOARD
        : ROUTES.PORTAL_DASHBOARD;
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
