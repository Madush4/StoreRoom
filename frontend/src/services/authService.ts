import { http } from '../lib/http';
import type { AuthUser, LoginResult, ProfileInput } from '../types/api';

export const authService = {
  login: (email: string, password: string) =>
    http.post<{ data: LoginResult }>('/auth/login', { email, password }).then((r) => r.data.data),
  updateProfile: (input: ProfileInput) => http.patch<{ data: AuthUser }>('/auth/me', input).then((r) => r.data.data),
  changePassword: (currentPassword: string, newPassword: string) =>
    http.post('/auth/password', { currentPassword, newPassword }).then(() => undefined),
  me: () => http.get<{ data: AuthUser }>('/auth/me').then((r) => r.data.data),
};
