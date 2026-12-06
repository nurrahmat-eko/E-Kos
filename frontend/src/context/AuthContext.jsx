import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient, registerAuthErrorHandlers } from '@/services/apiClient';
import { IDENTITY_STATUS, USER_ROLE } from '@/constants/enums';

export const AuthContext = createContext(null);

const PREVIEW_PERSONAS = {
  prospective: {
    user: {
      id: 'usr-preview-prospect',
      name: 'Siti Rahma',
      email: 'siti@ekos.local',
      role: USER_ROLE.USER,
      status: 'ACTIVE',
      mustChangePassword: false,
    },
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotificationsCount: 1,
    isPreview: true,
  },
  tenant: {
    user: {
      id: 'usr-preview-tenant',
      name: 'Raka Pratama',
      email: 'raka@ekos.local',
      role: USER_ROLE.USER,
      status: 'ACTIVE',
      mustChangePassword: false,
    },
    isActiveTenant: true,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotificationsCount: 2,
    isPreview: true,
  },
  admin: {
    user: {
      id: 'usr-preview-admin',
      name: 'Pengelola Kos',
      email: 'admin@ekos.local',
      role: USER_ROLE.ADMIN,
      status: 'ACTIVE',
      mustChangePassword: false,
    },
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.APPROVED,
    unreadNotificationsCount: 4,
    isPreview: true,
  },
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    user: null,
    isActiveTenant: false,
    identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
    unreadNotificationsCount: 0,
    isPreview: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setSession({
      user: null,
      isActiveTenant: false,
      identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
      unreadNotificationsCount: 0,
      isPreview: false,
    });
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/auth/me');
      const payload = data?.data || {};
      setSession({
        user: payload.user || null,
        isActiveTenant: Boolean(payload.isActiveTenant),
        identityStatus: payload.identityStatus || IDENTITY_STATUS.NOT_UPLOADED,
        unreadNotificationsCount: Number(payload.unreadNotificationsCount || 0),
        isPreview: false,
      });
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    registerAuthErrorHandlers({
      onUnauthorized: () => {
        setSession((prev) => (prev.isPreview ? prev : {
          user: null,
          isActiveTenant: false,
          identityStatus: IDENTITY_STATUS.NOT_UPLOADED,
          unreadNotificationsCount: 0,
          isPreview: false,
        }));
      },
      onPasswordChangeRequired: () => {
        setSession((prev) =>
          prev.user
            ? { ...prev, user: { ...prev.user, mustChangePassword: true } }
            : prev
        );
      },
    });
    fetchMe();
  }, [fetchMe]);

  const login = useCallback(async (credentials) => {
    const { data } = await apiClient.post('/auth/login', credentials);
    const payload = data?.data || {};
    setSession({
      user: payload.user || null,
      isActiveTenant: Boolean(payload.isActiveTenant),
      identityStatus: payload.identityStatus || IDENTITY_STATUS.NOT_UPLOADED,
      unreadNotificationsCount: Number(payload.unreadNotificationsCount || 0),
      isPreview: false,
    });
    return payload;
  }, []);

  const register = useCallback(async (body) => {
    const { data } = await apiClient.post('/auth/register', body);
    return data?.data;
  }, []);

  const changePassword = useCallback(async (body) => {
    await apiClient.post('/auth/change-password', body);
    setSession((prev) =>
      prev.user
        ? { ...prev, user: { ...prev.user, mustChangePassword: false } }
        : prev
    );
  }, []);

  const logout = useCallback(async () => {
    try {
      if (!session.isPreview) {
        await apiClient.post('/auth/logout');
      }
    } catch {
      // Abaikan error network saat logout agar state klien tetap bersih
    } finally {
      clearSession();
    }
  }, [clearSession, session.isPreview]);

  // Helper khusus lingkungan pengembangan lokal agar UI Portal/Admin dapat dicoba
  // sembari endpoint backend selesai diimplementasikan.
  const enterPreviewSession = useCallback((personaKey) => {
    const persona = PREVIEW_PERSONAS[personaKey];
    if (persona) {
      setSession(persona);
    }
  }, []);

  const value = useMemo(
    () => ({
      ...session,
      mustChangePassword: Boolean(session.user?.mustChangePassword),
      isLoading,
      login,
      register,
      changePassword,
      logout,
      refreshSession: fetchMe,
      enterPreviewSession,
    }),
    [session, isLoading, login, register, changePassword, logout, fetchMe, enterPreviewSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
