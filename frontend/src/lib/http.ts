import axios from 'axios';
import type { ApiErrorBody, FieldIssue } from '../types/api';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
export const TOKEN_KEY = 'admin_token';

/** One error type for the whole app, whether it came from Axios or Fetch. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: FieldIssue[]) {
    super(message);
  }
}

export const http = axios.create({ baseURL: `${API_URL}/api`, timeout: 15000 });

// Attach the JWT to every request.
http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn every failure into an ApiError so components only handle one shape.
http.interceptors.response.use(
  (response) => response,
  (err: unknown) => {
    if (axios.isCancel(err)) return Promise.reject(err);
    if (axios.isAxiosError<ApiErrorBody>(err)) {
      const body = err.response?.data?.error;
      const status = err.response?.status ?? 0;
      if (status === 401 && !err.config?.url?.includes('/auth/login')) window.dispatchEvent(new Event('auth:expired'));
      return Promise.reject(
        new ApiError(
          status,
          body?.code ?? (err.response ? 'UNEXPECTED' : 'NETWORK_ERROR'),
          body?.message ?? (err.response ? 'Unexpected server response' : 'Cannot reach the server. Check that the API is running.'),
          body?.details,
        ),
      );
    }
    return Promise.reject(err);
  },
);

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
