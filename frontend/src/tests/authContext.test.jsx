// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, mapMePayloadToSession } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { apiClient, registerAuthErrorHandlers } from '@/services/apiClient';
import { IDENTITY_STATUS } from '@/constants/enums';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function AuthProbe({ onReady }) {
  const auth = useAuth();
  if (!auth.isLoading && onReady) {
    onReady(auth);
  }
  return (
    <div>
      <span data-testid="loading">{String(auth.isLoading)}</span>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
      <span data-testid="must-change">{String(auth.mustChangePassword)}</span>
      <span data-testid="active-tenant">{String(auth.isActiveTenant)}</span>
      <span data-testid="identity-status">{auth.identityStatus}</span>
      <span data-testid="unread">{auth.unreadNotifications}</span>
      <span data-testid="has-preview">{String('enterPreviewSession' in auth)}</span>
      <span data-testid="notice">{auth.sessionNotice || ''}</span>
    </div>
  );
}

describe('AuthContext alignment dengan backend /api/v1/auth', () => {
  it('memetakan payload GET /auth/me ({ user, identity, activeLease, unreadNotifications })', () => {
    const mapped = mapMePayloadToSession({
      user: { id: 'u1', name: 'Raka', email: 'raka@ekos.local', role: 'USER', mustChangePassword: false },
      identity: { status: IDENTITY_STATUS.APPROVED, version: 2 },
      activeLease: { id: 'l1', roomNumber: 'A-101', status: 'ACTIVE' },
      unreadNotifications: 3,
    });

    expect(mapped.isAuthenticated).toBe(true);
    expect(mapped.isActiveTenant).toBe(true);
    expect(mapped.identityStatus).toBe(IDENTITY_STATUS.APPROVED);
    expect(mapped.unreadNotifications).toBe(3);
    expect(mapped.unreadNotificationsCount).toBe(3);
    expect(mapped.activeLease.roomNumber).toBe('A-101');
  });

  it('tidak membersihkan cache query saat GET /auth/me awal mengembalikan 401 untuk guest', async () => {
    const clearCache = vi.fn();
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce({
      response: { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Belum login' } } },
      config: { url: '/auth/me' },
    });

    render(
      <AuthProvider onClearCache={clearCache}>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('false');
    expect(clearCache).not.toHaveBeenCalled();

    const rejectionHandler = apiClient.interceptors.response.handlers[0].rejected;
    await act(async () => {
      await rejectionHandler({
        response: { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Expired' } } },
        config: { url: '/auth/me' },
      }).catch(() => {});
    });
    expect(clearCache).not.toHaveBeenCalled();
  });

  it('tidak lagi mengekspos enterPreviewSession atau data pratinjau dev', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce({ response: { status: 401 } });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    expect(screen.getByTestId('has-preview').textContent).toBe('false');
  });

  it('mempertahankan sesi terkunci saat GET /auth/me mengembalikan 403 PASSWORD_CHANGE_REQUIRED', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce({
      response: {
        status: 403,
        data: { error: { code: 'PASSWORD_CHANGE_REQUIRED', message: 'Harus ganti password.' } },
      },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('true');
    expect(screen.getByTestId('must-change').textContent).toBe('true');
  });

  it('membersihkan sesi dan mengisi sessionNotice saat 403 ACCOUNT_INACTIVE', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          error: {
            code: 'ACCOUNT_INACTIVE',
            message: 'Akun Anda sedang dinonaktifkan. Silakan hubungi admin.',
          },
        },
      },
    });

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    expect(screen.getByTestId('authenticated').textContent).toBe('false');
    expect(screen.getByTestId('notice').textContent).toContain('dinonaktifkan');
  });

  it('membersihkan cache query saat logout dan saat handler onUnauthorized dipanggil', async () => {
    const clearCache = vi.fn();
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        data: {
          user: { id: 'u1', name: 'Raka', email: 'raka@ekos.local', role: 'USER', mustChangePassword: false },
          identity: { status: IDENTITY_STATUS.APPROVED },
          activeLease: null,
          unreadNotifications: 0,
        },
      },
    });
    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: { success: true } });

    let authApi;
    render(
      <AuthProvider onClearCache={clearCache}>
        <AuthProbe onReady={(a) => { authApi = a; }} />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated').textContent).toBe('true');
    });

    await act(async () => {
      await authApi.logout();
    });

    expect(clearCache).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('authenticated').textContent).toBe('false');

    // Simulasikan pemanggilan callback 401 melalui interceptor error handler
    const captured = {};
    const origRegister = registerAuthErrorHandlers;
    expect(typeof origRegister).toBe('function');
    const rejectionHandler = apiClient.interceptors.response.handlers[0].rejected;
    await act(async () => {
      await rejectionHandler({
        response: { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Expired' } } },
        config: { url: '/bills/me' },
      }).catch(() => {});
    });
    expect(clearCache).toHaveBeenCalledTimes(2);
    expect(captured).toEqual({});
  });

  it('login normal otomatis memuat /auth/me untuk mengisi identity, activeLease, dan unreadNotifications', async () => {
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce({ response: { status: 401 } })
      .mockResolvedValueOnce({
        data: {
          data: {
            user: { id: 'u1', name: 'Raka', email: 'raka@ekos.local', role: 'USER', mustChangePassword: false },
            identity: { status: IDENTITY_STATUS.APPROVED },
            activeLease: { id: 'l1', roomNumber: 'A-101' },
            unreadNotifications: 2,
          },
        },
      });

    vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        data: {
          user: { id: 'u1', name: 'Raka', email: 'raka@ekos.local', role: 'USER', mustChangePassword: false },
          isActiveTenant: true,
        },
      },
    });

    let authApi;
    render(
      <AuthProvider>
        <AuthProbe onReady={(a) => { authApi = a; }} />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await authApi.login({ email: 'raka@ekos.local', password: 'password123' });
    });

    expect(getSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('active-tenant').textContent).toBe('true');
    expect(screen.getByTestId('identity-status').textContent).toBe(IDENTITY_STATUS.APPROVED);
    expect(screen.getByTestId('unread').textContent).toBe('2');
  });
});
