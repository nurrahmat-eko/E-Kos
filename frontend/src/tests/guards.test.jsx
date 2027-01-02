// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/context/AuthContext';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { GuestRoute } from '@/routes/GuestRoute';
import { AppRoutes } from '@/routes';
import { IDENTITY_STATUS, USER_ROLE } from '@/constants/enums';
import { ROUTES } from '@/routes/routePaths';

afterEach(cleanup);

function renderWithAuth(authValue, initialEntry, routes) {
  const value = {
    user: null,
    isAuthenticated: false,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
    mustChangePassword: false,
    isLoading: false,
    ...authValue,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>{routes}</Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Route Guards (ProtectedRoute, RoleRoute, GuestRoute)', () => {
  it('ProtectedRoute mengarahkan pengguna belum login ke /login', () => {
    renderWithAuth(
      { user: null, isAuthenticated: false },
      ROUTES.PORTAL_DASHBOARD,
      <>
        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.PORTAL_DASHBOARD} element={<div>Portal Content</div>} />
        </Route>
        <Route path={ROUTES.LOGIN} element={<div>Login Page</div>} />
      </>
    );

    expect(screen.getByText('Login Page')).toBeTruthy();
  });

  it('ProtectedRoute memaksa mustChangePassword menuju /change-password', () => {
    renderWithAuth(
      { user: { role: USER_ROLE.USER, mustChangePassword: true }, isAuthenticated: true, mustChangePassword: true },
      ROUTES.PORTAL_DASHBOARD,
      <>
        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.PORTAL_DASHBOARD} element={<div>Portal Content</div>} />
          <Route path={ROUTES.CHANGE_PASSWORD} element={<div>Change Password Page</div>} />
        </Route>
      </>
    );

    expect(screen.getByText('Change Password Page')).toBeTruthy();
  });

  it('RoleRoute mengarahkan peran yang salah ke portal masing-masing', () => {
    renderWithAuth(
      { user: { role: USER_ROLE.USER }, isAuthenticated: true },
      ROUTES.ADMIN_DASHBOARD,
      <>
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]} />}>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<div>Admin Area</div>} />
        </Route>
        <Route path={ROUTES.PORTAL_DASHBOARD} element={<div>User Portal</div>} />
      </>
    );

    expect(screen.getByText('User Portal')).toBeTruthy();
  });

  it('RoleRoute menegakkan requireApprovedIdentity, forbidActiveTenant, dan requireActiveTenant', () => {
    renderWithAuth(
      { user: { role: USER_ROLE.USER }, isAuthenticated: true, identityStatus: IDENTITY_STATUS.PENDING_VERIFICATION },
      '/portal/checkout/r1',
      <>
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.USER]} requireApprovedIdentity />}>
          <Route path="/portal/checkout/:roomId" element={<div>Checkout</div>} />
        </Route>
        <Route path={ROUTES.PORTAL_IDENTITY} element={<div>Identity Page</div>} />
      </>
    );
    expect(screen.getByText('Identity Page')).toBeTruthy();
    cleanup();

    renderWithAuth(
      { user: { role: USER_ROLE.USER }, isAuthenticated: true, identityStatus: IDENTITY_STATUS.APPROVED, isActiveTenant: true },
      '/portal/checkout/r1',
      <>
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.USER]} forbidActiveTenant />}>
          <Route path="/portal/checkout/:roomId" element={<div>Checkout</div>} />
        </Route>
        <Route path={ROUTES.PORTAL_LEASE} element={<div>Lease Page</div>} />
      </>
    );
    expect(screen.getByText('Lease Page')).toBeTruthy();
    cleanup();

    renderWithAuth(
      { user: { role: USER_ROLE.USER }, isAuthenticated: true, isActiveTenant: false },
      ROUTES.PORTAL_RENEWAL,
      <>
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.USER]} requireActiveTenant />}>
          <Route path={ROUTES.PORTAL_RENEWAL} element={<div>Renewal Page</div>} />
        </Route>
        <Route path={ROUTES.PORTAL_DASHBOARD} element={<div>Portal Dashboard</div>} />
      </>
    );
    expect(screen.getByText('Portal Dashboard')).toBeTruthy();
  });

  it('GuestRoute mengarahkan pengguna yang sudah login ke /portal atau /admin', () => {
    renderWithAuth(
      { user: { role: USER_ROLE.ADMIN }, isAuthenticated: true },
      ROUTES.LOGIN,
      <>
        <Route element={<GuestRoute />}>
          <Route path={ROUTES.LOGIN} element={<div>Login Page</div>} />
        </Route>
        <Route path={ROUTES.ADMIN_DASHBOARD} element={<div>Admin Dashboard</div>} />
      </>
    );
    expect(screen.getByText('Admin Dashboard')).toBeTruthy();
  });

  it('rute /account melindungi guest & mustChangePassword, serta alias /akun redirect ke /account', () => {
    const renderApp = (authValue, initialEntry) => {
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      return render(
        <QueryClientProvider client={qc}>
          <AuthContext.Provider
            value={{
              user: null,
              isAuthenticated: false,
              isActiveTenant: false,
              identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
              activeLease: null,
              unreadNotificationsCount: 0,
              mustChangePassword: false,
              isLoading: false,
              logout: () => {},
              clearSessionNotice: () => {},
              ...authValue,
            }}
          >
            <MemoryRouter initialEntries={[initialEntry]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthContext.Provider>
        </QueryClientProvider>
      );
    };

    // Guest membuka /account -> diarahkan ke /login
    renderApp({ user: null, isAuthenticated: false }, ROUTES.ACCOUNT);
    expect(screen.getByRole('heading', { level: 1, name: 'Sudah pulang?' })).toBeTruthy();
    cleanup();

    // User wajib ganti password membuka /account -> diarahkan ke /change-password
    renderApp(
      {
        user: { id: 'u1', name: 'Budi', role: USER_ROLE.USER, mustChangePassword: true },
        isAuthenticated: true,
        mustChangePassword: true,
      },
      ROUTES.ACCOUNT
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Password baru.' })).toBeTruthy();
    cleanup();

    // Alias /akun saat login -> diarahkan ke /account dan merender AccountPage
    renderApp(
      {
        user: { id: 'u1', name: 'Budi Santoso', email: 'budi@ekos.local', role: USER_ROLE.USER },
        isAuthenticated: true,
      },
      '/akun'
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Akun saya' })).toBeTruthy();
  });
});
