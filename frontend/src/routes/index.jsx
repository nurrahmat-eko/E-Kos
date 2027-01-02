import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/routes/routePaths';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { GuestRoute } from '@/routes/GuestRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { USER_ROLE } from '@/constants/enums';

import { PublicLayout } from '@/components/layout/PublicLayout';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';

// Publik
import { HomePage } from '@/pages/public/HomePage';
import { RoomCatalogPage } from '@/pages/public/RoomCatalogPage';
import { RoomDetailPage } from '@/pages/public/RoomDetailPage';
import { HouseRulesPage } from '@/pages/public/HouseRulesPage';

// Auth & Akun
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage';
import { AccountPage } from '@/pages/account/AccountPage';

// Portal Pengguna
import { PortalDashboardPage } from '@/pages/prospective-tenant/PortalDashboardPage';
import { IdentityVerificationPage } from '@/pages/prospective-tenant/IdentityVerificationPage';
import { CheckoutRoomPage } from '@/pages/prospective-tenant/CheckoutRoomPage';
import { MyLeasePage } from '@/pages/tenant/MyLeasePage';
import { RenewalPage } from '@/pages/tenant/RenewalPage';
import { MyPaymentsPage } from '@/pages/tenant/MyPaymentsPage';
import { ReceiptPage } from '@/pages/tenant/ReceiptPage';
import { MyRefundsPage } from '@/pages/tenant/MyRefundsPage';
import { MyBillsPage } from '@/pages/tenant/MyBillsPage';
import { MyComplaintsPage } from '@/pages/tenant/MyComplaintsPage';
import { NotificationsPage } from '@/pages/tenant/NotificationsPage';

// Portal Admin
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminRoomsPage } from '@/pages/admin/AdminRoomsPage';
import { AdminPricingPage } from '@/pages/admin/AdminPricingPage';
import { AdminHouseRulesPage } from '@/pages/admin/AdminHouseRulesPage';
import { AdminIdentitiesPage } from '@/pages/admin/AdminIdentitiesPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminLeasesPage } from '@/pages/admin/AdminLeasesPage';
import { AdminRefundsPage } from '@/pages/admin/AdminRefundsPage';
import { AdminBillsPage } from '@/pages/admin/AdminBillsPage';
import { AdminComplaintsPage } from '@/pages/admin/AdminComplaintsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Rute Publik & Autentikasi */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.ROOMS} element={<RoomCatalogPage />} />
        <Route path={ROUTES.ROOM_DETAIL} element={<RoomDetailPage />} />
        <Route path={ROUTES.HOUSE_RULES} element={<HouseRulesPage />} />
        <Route element={<GuestRoute />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path={ROUTES.ACCOUNT} element={<AccountPage />} />
        </Route>
      </Route>

      {/* Wajib ganti password dirender di luar PublicLayout agar navigasi publik tidak terbuka */}
      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.CHANGE_PASSWORD} element={<ChangePasswordPage />} />
      </Route>

      {/* Rute Terproteksi */}
      <Route element={<ProtectedRoute />}>
        {/* Portal Pengguna (Calon Penyewa & Penyewa Aktif) */}
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.USER]} />}>
          <Route element={<PortalLayout />}>
            <Route path={ROUTES.PORTAL_DASHBOARD} element={<PortalDashboardPage />} />
            <Route path={ROUTES.PORTAL_IDENTITY} element={<IdentityVerificationPage />} />
            <Route path={ROUTES.PORTAL_LEASE} element={<MyLeasePage />} />
            <Route path={ROUTES.PORTAL_PAYMENTS} element={<MyPaymentsPage />} />
            <Route path={ROUTES.PORTAL_RECEIPT} element={<ReceiptPage />} />
            <Route path={ROUTES.PORTAL_REFUNDS} element={<MyRefundsPage />} />
            <Route path={ROUTES.PORTAL_BILLS} element={<MyBillsPage />} />
            <Route path={ROUTES.PORTAL_COMPLAINTS} element={<MyComplaintsPage />} />
            <Route path={ROUTES.PORTAL_NOTIFICATIONS} element={<NotificationsPage />} />

            {/* Checkout: wajib identitas Disetujui & tanpa sewa aktif */}
            <Route
              element={
                <RoleRoute
                  allowedRoles={[USER_ROLE.USER]}
                  requireApprovedIdentity
                  forbidActiveTenant
                />
              }
            >
              <Route path={ROUTES.PORTAL_CHECKOUT} element={<CheckoutRoomPage />} />
            </Route>

            {/* Perpanjangan: khusus Penyewa Aktif */}
            <Route
              element={<RoleRoute allowedRoles={[USER_ROLE.USER]} requireActiveTenant />}
            >
              <Route path={ROUTES.PORTAL_RENEWAL} element={<RenewalPage />} />
            </Route>
          </Route>
        </Route>

        {/* Portal Admin */}
        <Route element={<RoleRoute allowedRoles={[USER_ROLE.ADMIN]} />}>
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
            <Route path={ROUTES.ADMIN_ROOMS} element={<AdminRoomsPage />} />
            <Route path={ROUTES.ADMIN_PRICING} element={<AdminPricingPage />} />
            <Route path={ROUTES.ADMIN_HOUSE_RULES} element={<AdminHouseRulesPage />} />
            <Route path={ROUTES.ADMIN_IDENTITIES} element={<AdminIdentitiesPage />} />
            <Route path={ROUTES.ADMIN_PAYMENTS} element={<AdminPaymentsPage />} />
            <Route path={ROUTES.ADMIN_RECEIPT} element={<ReceiptPage />} />
            <Route path={ROUTES.ADMIN_LEASES} element={<AdminLeasesPage />} />
            <Route path={ROUTES.ADMIN_REFUNDS} element={<AdminRefundsPage />} />
            <Route path={ROUTES.ADMIN_BILLS} element={<AdminBillsPage />} />
            <Route path={ROUTES.ADMIN_COMPLAINTS} element={<AdminComplaintsPage />} />
            <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
            <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReportsPage />} />
            <Route path={ROUTES.ADMIN_AUDIT_LOGS} element={<AdminAuditLogsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="/akun" element={<Navigate to={ROUTES.ACCOUNT} replace />} />
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
