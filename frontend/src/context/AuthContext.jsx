import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient, registerAuthErrorHandlers } from '@/services/apiClient';
import { IDENTITY_STATUS, USER_ROLE } from '@/constants/enums';

export const AuthContext = createContext(null);

const INITIAL_SESSION = {
  user: null,
  identity: { status: IDENTITY_STATUS.NOT_UPLOADED },
  activeLease: null,
  isActiveTenant: false,
  identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
  unreadNotifications: 0,
  unreadNotificationsCount: 0,
  mustChangePassword: false,
  isAuthenticated: false,
  isPreview: false,
};

const PREVIEW_PERSONAS = {
  prospective: {
    user: {
      id: 'usr-preview-prospect',
      name: 'Siti Rahma',
      email: 'siti@ekos.local',
      role: USER_ROLE.USER,
      mustChangePassword: false,
    },
    identity: { status: IDENTITY_STATUS.APPROVED, version: 1 },
    activeLease: null,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotifications: 1,
    unreadNotificationsCount: 1,
    mustChangePassword: false,
    isAuthenticated: true,
    isPreview: true,
  },
  tenant: {
    user: {
      id: 'usr-preview-tenant',
      name: 'Raka Pratama',
      email: 'raka@ekos.local',
      role: USER_ROLE.USER,
      mustChangePassword: false,
    },
    identity: { status: IDENTITY_STATUS.APPROVED, version: 2 },
    activeLease: {
      id: 'lease-1',
      roomId: 'room-a101',
      roomNumber: 'A-101',
      startDate: '2026-06-06',
      anchorDate: '2026-06-06',
      accumulatedMonths: 6,
      endDate: '2026-12-12',
      status: 'ACTIVE',
      isManual: false,
    },
    isActiveTenant: true,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotifications: 2,
    unreadNotificationsCount: 2,
    mustChangePassword: false,
    isAuthenticated: true,
    isPreview: true,
  },
  admin: {
    user: {
      id: 'usr-preview-admin',
      name: 'Pengelola Kos',
      email: 'admin@ekos.local',
      role: USER_ROLE.ADMIN,
      mustChangePassword: false,
    },
    identity: { status: IDENTITY_STATUS.APPROVED },
    activeLease: null,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotifications: 4,
    unreadNotificationsCount: 4,
    mustChangePassword: false,
    isAuthenticated: true,
    isPreview: true,
  },
};

/**
 * Memetakan respons GET /api/v1/auth/me dari backend:
 * { user, identity, activeLease, unreadNotifications }
 */
export function mapMePayloadToSession(payload = {}) {
  const user = payload.user || null;
  const identity = payload.identity || { status: IDENTITY_STATUS.NOT_UPLOADED };
  const activeLease = payload.activeLease || null;
  const unread = Number(payload.unreadNotifications ?? 0);

  return {
    user,
    identity,
    activeLease,
    isActiveTenant: Boolean(activeLease),
    identityStatus: identity.status || IDENTITY_STATUS.NOT_UPLOADED,
    unreadNotifications: unread,
    unreadNotificationsCount: unread,
    mustChangePassword: Boolean(user?.mustChangePassword),
    isAuthenticated: Boolean(user),
    isPreview: false,
  };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(INITIAL_SESSION);
  const [sessionNotice, setSessionNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setSession(INITIAL_SESSION);
  }, []);

  const markPasswordChangeRequired = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      user: prev.user
        ? { ...prev.user, mustChangePassword: true }
        : { mustChangePassword: true },
      mustChangePassword: true,
      isAuthenticated: true,
      isPreview: false,
    }));
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/auth/me');
      const mapped = mapMePayloadToSession(data?.data);
      setSession(mapped);
      setSessionNotice(null);
      return mapped;
    } catch (error) {
      const status = error?.response?.status;
      const code = error?.response?.data?.error?.code;

      // Backend menjalankan enforcePasswordChanged pada GET /auth/me.
      // Jika cookie valid namun wajib ganti password, pertahankan sesi terkunci
      // agar ProtectedRoute mengarahkan pengguna ke /change-password.
      if (status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
        markPasswordChangeRequired();
        return null;
      }

      if (status === 403 && code === 'ACCOUNT_INACTIVE') {
        setSessionNotice(
          error?.response?.data?.error?.message ||
            'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.'
        );
      }

      clearSession();
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession, markPasswordChangeRequired]);

  useEffect(() => {
    registerAuthErrorHandlers({
      onUnauthorized: () => {
        setSession((prev) => (prev.isPreview ? prev : INITIAL_SESSION));
      },
      onAccountInactive: (message) => {
        setSessionNotice(
          message || 'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.'
        );
        setSession((prev) => (prev.isPreview ? prev : INITIAL_SESSION));
      },
      onPasswordChangeRequired: () => {
        markPasswordChangeRequired();
      },
    });
    fetchMe();
  }, [fetchMe, markPasswordChangeRequired]);

  const login = useCallback(
    async (credentials) => {
      setSessionNotice(null);
      const { data } = await apiClient.post('/auth/login', credentials);
      const payload = data?.data || {};
      const user = payload.user || null;
      const mustChange = Boolean(user?.mustChangePassword);

      // Set sesi awal dari respons login ({ user, isActiveTenant })
      setSession((prev) => ({
        ...prev,
        user,
        isActiveTenant: Boolean(payload.isActiveTenant),
        mustChangePassword: mustChange,
        isAuthenticated: Boolean(user),
        isPreview: false,
      }));

      // Jika tidak wajib ganti password, langsung ambil profil lengkap (/auth/me)
      // untuk mengisi identity, activeLease, dan unreadNotifications.
      if (user && !mustChange) {
        const fullSession = await fetchMe();
        return fullSession || payload;
      }

      return payload;
    },
    [fetchMe]
  );

  const register = useCallback(async (body) => {
    const { data } = await apiClient.post('/auth/register', body);
    return data?.data;
  }, []);

  const changePassword = useCallback(
    async (body) => {
      await apiClient.post('/auth/change-password', body);
      // Setelah mustChangePassword=false di server, muat ulang /auth/me agar
      // user.role, identity, activeLease, dan notifikasi terisi penuh.
      const updated = await fetchMe();
      return updated;
    },
    [fetchMe]
  );

  const logout = useCallback(async () => {
    try {
      if (!session.isPreview) {
        await apiClient.post('/auth/logout');
      }
    } catch {
      // Abaikan error network saat logout agar state klien tetap bersih
    } finally {
      setSessionNotice(null);
      clearSession();
    }
  }, [clearSession, session.isPreview]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  // Helper khusus lingkungan pengembangan lokal agar UI Portal/Admin dapat dicoba
  // meskipun server backend tidak sedang dijalankan.
  const enterPreviewSession = useCallback((personaKey) => {
    const persona = PREVIEW_PERSONAS[personaKey];
    if (persona) {
      setSessionNotice(null);
      setSession(persona);
    }
  }, []);

  const value = useMemo(
    () => ({
      ...session,
      sessionNotice,
      clearSessionNotice,
      isLoading,
      login,
      register,
      changePassword,
      logout,
      refreshSession: fetchMe,
      enterPreviewSession,
    }),
    [
      session,
      sessionNotice,
      clearSessionNotice,
      isLoading,
      login,
      register,
      changePassword,
      logout,
      fetchMe,
      enterPreviewSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
