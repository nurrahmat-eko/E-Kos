export const ROUTES = {
  // Publik
  HOME: '/',
  ROOMS: '/rooms',
  ROOM_DETAIL: '/rooms/:id',
  HOUSE_RULES: '/house-rules',

  // Autentikasi
  LOGIN: '/login',
  REGISTER: '/register',
  CHANGE_PASSWORD: '/change-password',
  ACCOUNT: '/account',

  // Portal Pengguna (Calon Penyewa & Penyewa)
  PORTAL_DASHBOARD: '/portal',
  PORTAL_IDENTITY: '/portal/identity',
  PORTAL_CHECKOUT: '/portal/checkout/:roomId',
  PORTAL_LEASE: '/portal/lease',
  PORTAL_RENEWAL: '/portal/lease/renew',
  PORTAL_PAYMENTS: '/portal/payments',
  PORTAL_RECEIPT: '/portal/payments/:id/receipt',
  PORTAL_REFUNDS: '/portal/refunds',
  PORTAL_BILLS: '/portal/bills',
  PORTAL_COMPLAINTS: '/portal/complaints',
  PORTAL_NOTIFICATIONS: '/portal/notifications',

  // Portal Admin
  ADMIN_DASHBOARD: '/admin',
  ADMIN_ROOMS: '/admin/rooms',
  ADMIN_PRICING: '/admin/pricing',
  ADMIN_HOUSE_RULES: '/admin/house-rules',
  ADMIN_IDENTITIES: '/admin/identities',
  ADMIN_PAYMENTS: '/admin/payments',
  ADMIN_RECEIPT: '/admin/payments/:id/receipt',
  ADMIN_LEASES: '/admin/leases',
  ADMIN_REFUNDS: '/admin/refunds',
  ADMIN_BILLS: '/admin/bills',
  ADMIN_COMPLAINTS: '/admin/complaints',
  ADMIN_USERS: '/admin/users',
  ADMIN_REPORTS: '/admin/reports',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',
};
