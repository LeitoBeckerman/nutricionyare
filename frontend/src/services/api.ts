import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
  timeout: 5000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const session = window.sessionStorage.getItem('nutriquenta_session');
  if (session) {
    try {
      const parsed: unknown = JSON.parse(session);
      if (
        typeof parsed === 'object'
        && parsed !== null
        && 'accessToken' in parsed
        && typeof parsed.accessToken === 'string'
      ) {
        config.headers.Authorization = `Bearer ${parsed.accessToken}`;
      }
    } catch {
      window.sessionStorage.removeItem('nutriquenta_session');
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error)
      && error.response?.status === 401
      && window.sessionStorage.getItem('nutriquenta_session')
    ) {
      window.dispatchEvent(new Event('nutriquenta:session-expired'));
    }
    return Promise.reject(error);
  },
);
