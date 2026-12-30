import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

let authEventHandlers = {
  onUnauthorized: null,
  onAccountInactive: null,
  onPasswordChangeRequired: null,
};

export function registerAuthErrorHandlers(handlers) {
  authEventHandlers = { ...authEventHandlers, ...handlers };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.error?.code;
    const message = error?.response?.data?.error?.message;
    const url = error?.config?.url || '';

    // Jangan anggap gagal login atau cek sesi awal (/auth/me) sebagai sesi kadaluarsa global
    const isAuthCredentialOrBootstrapCall =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/me');

    if (status === 401 && !isAuthCredentialOrBootstrapCall && authEventHandlers.onUnauthorized) {
      authEventHandlers.onUnauthorized(message);
    } else if (status === 403 && code === 'ACCOUNT_INACTIVE' && !isAuthCredentialOrBootstrapCall) {
      if (authEventHandlers.onAccountInactive) {
        authEventHandlers.onAccountInactive(message);
      } else if (authEventHandlers.onUnauthorized) {
        authEventHandlers.onUnauthorized(message);
      }
    } else if (
      status === 403 &&
      code === 'PASSWORD_CHANGE_REQUIRED' &&
      authEventHandlers.onPasswordChangeRequired
    ) {
      authEventHandlers.onPasswordChangeRequired();
    }

    return Promise.reject(error);
  }
);
