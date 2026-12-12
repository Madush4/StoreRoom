import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getDashboardStats } from '../services/dashboardService';
import { errorMessage } from '../lib/http';
import type { DashboardStats } from '../types/api';

interface StatsState {
  stats: DashboardStats | null; loading: boolean; error: string;
  refresh: () => Promise<void>; // fetch now
  refreshSoon: () => void;      // fetch after a short pause (collapses rapid changes into one call)
}
const Ctx = createContext<StatsState | null>(null);

// One shared copy of the dashboard stats: the Dashboard page and the notification bell both read it.
export function StatsProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const ctrl = useRef<AbortController | null>(null);
  const timer = useRef<number>();

  const refresh = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    try {
      setStats(await getDashboardStats(c.signal));
      setError('');
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setError(errorMessage(e));
    } finally {
      if (!c.signal.aborted) setLoading(false);
    }
  }, []);

  const refreshSoon = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void refresh(); }, 800);
  }, [refresh]);

  useEffect(() => {
    void refresh();
    return () => { ctrl.current?.abort(); window.clearTimeout(timer.current); };
  }, [refresh]);

  const value = useMemo(() => ({ stats, loading, error, refresh, refreshSoon }), [stats, loading, error, refresh, refreshSoon]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStats = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStats must be used inside StatsProvider');
  return c;
};
