import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCircle2, PackageX } from 'lucide-react';
import { useStats } from '../context/StatsContext';
import { cx } from './ui';

export function NotificationBell() {
  const { stats } = useStats();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const count = (stats?.lowStockCount ?? 0) + (stats?.outOfStockCount ?? 0);
  const alerts = stats?.lowStockProducts ?? [];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label={count ? `${count} stock alerts` : 'Notifications'} aria-expanded={open}
        className="relative rounded-xl p-2 text-muted transition-colors hover:bg-sunken hover:text-ink">
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-on-danger">{count > 99 ? '99+' : count}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] animate-pop-in overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-semibold">Stock alerts</p>
            {count > 0 && <span className="text-xs text-muted">{count} need attention</span>}
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <CheckCircle2 className="mb-2 h-6 w-6 text-primary" />
              <p className="text-sm font-medium">All stocked up</p>
              <p className="text-xs text-muted">Nothing is running low right now.</p>
            </div>
          ) : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto">
              {alerts.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', p.stock === 0 ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn')}>
                    {p.stock === 0 ? <PackageX className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted">{p.stock === 0 ? 'Out of stock' : `Only ${p.stock} left`}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex border-t border-line text-sm">
            <Link to="/products?availability=low_stock" onClick={() => setOpen(false)} className="flex-1 px-4 py-3 text-center font-medium text-primary hover:bg-sunken">Low stock</Link>
            <Link to="/products?availability=out_of_stock" onClick={() => setOpen(false)} className="flex-1 border-l border-line px-4 py-3 text-center font-medium text-primary hover:bg-sunken">Out of stock</Link>
          </div>
        </div>
      )}
    </div>
  );
}
