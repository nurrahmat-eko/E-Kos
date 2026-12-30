import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient, registerAuthErrorHandlers } from '@/services/apiClient';
import { IDENTITY_STATUS } from '@/constants/enums';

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
  };
}

export function AuthProvider({ children, onClearCache }) {
  const [session, setSession] = useState(INITIAL_SESSION);
  const [sessionNotice, setSessionNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const clearCacheRef = useRef(onClearCache);
  const wasAuthenticatedRef = useRef(false);

  useEffect(() => {
    clearCacheRef.current = onClearCache;
  }, [onClearCache]);

  useEffect(() => {
    wasAuthenticatedRef.current = session.isAuthenticated;
  }, [session.isAuthenticated]);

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

      if (status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
        markPasswordChangeRequired();
        return null;
      }

      if (status === 403 && code === 'ACCOUNT_INACTIVE') {
        setSessionNotice(
          error?.response?.data?.error?.message ||
            'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.'
        );
        clearCacheRef.current?.();
      } else if (status === 401 && wasAuthenticatedRef.current) {
        clearCacheRef.current?.();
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
        clearCacheRef.current?.();
        setSession(INITIAL_SESSION);
      },
      onAccountInactive: (message) => {
        clearCacheRef.current?.();
        setSessionNotice(
          message || 'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.'
        );
        setSession(INITIAL_SESSION);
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

      setSession((prev) => ({
        ...prev,
        user,
        isActiveTenant: Boolean(payload.isActiveTenant),
        mustChangePassword: mustChange,
        isAuthenticated: Boolean(user),
      }));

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
      const updated = await fetchMe();
      return updated;
    },
    [fetchMe]
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Abaikan error network saat logout agar state klien tetap bersih
    } finally {
      setSessionNotice(null);
      clearSession();
      clearCacheRef.current?.();
    }
  }, [clearSession]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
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
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
