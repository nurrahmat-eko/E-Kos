import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/routes/routePaths';

export function ProtectedRoute() {
  const { user, isAuthenticated, mustChangePassword, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          Memuat sesi Anda...
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !user && !mustChangePassword) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (mustChangePassword && location.pathname !== ROUTES.CHANGE_PASSWORD) {
    return <Navigate to={ROUTES.CHANGE_PASSWORD} replace />;
  }

  return <Outlet />;
}
