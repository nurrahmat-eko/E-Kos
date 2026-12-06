import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { IDENTITY_STATUS, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';

export function RoleRoute({
  allowedRoles,
  requireApprovedIdentity = false,
  requireActiveTenant = false,
  forbidActiveTenant = false,
}) {
  const { user, isActiveTenant, identityStatus } = useAuth();

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === USER_ROLE.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.PORTAL_DASHBOARD;
    return <Navigate to={fallback} replace />;
  }

  if (requireApprovedIdentity && identityStatus !== IDENTITY_STATUS.APPROVED) {
    return <Navigate to={ROUTES.PORTAL_IDENTITY} replace />;
  }

  if (forbidActiveTenant && isActiveTenant) {
    return <Navigate to={ROUTES.PORTAL_LEASE} replace />;
  }

  if (requireActiveTenant && !isActiveTenant) {
    return <Navigate to={ROUTES.PORTAL_DASHBOARD} replace />;
  }

  return <Outlet />;
}
