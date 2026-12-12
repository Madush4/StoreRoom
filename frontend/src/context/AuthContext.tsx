import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { TOKEN_KEY } from '../lib/http';
import type { AuthUser } from '../types/api';
import { useToast } from './ToastContext';

interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Replace the signed-in user after the profile is edited, so the sidebar and header update at once. */
  updateUser: (user: AuthUser) => void;
}
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const userRef = useRef<AuthUser | null>(null);
  userRef.current = user;

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Restore the session on page load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return setReady(true);
    authService.me().then(setUser).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setReady(true));
  }, []);

  // Fired by lib/http.ts and the fetch service when the API answers 401.
  useEffect(() => {
    const onExpired = () => {
      if (userRef.current) toast.error('Your session expired. Sign in again.');
      logout();
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout, toast]);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user } = await authService.login(email, password);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
  }, []);

  return <Ctx.Provider value={{ user, ready, login, logout, updateUser: setUser }}>{children}</Ctx.Provider>;
}

export const useAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
};
