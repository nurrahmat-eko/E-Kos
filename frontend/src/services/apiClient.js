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

    if (status === 401 && authEventHandlers.onUnauthorized) {
      authEventHandlers.onUnauthorized();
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
