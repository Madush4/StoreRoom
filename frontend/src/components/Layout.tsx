import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Moon, Package, Sun, Tags, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { cx } from './ui';
import { Avatar } from './Avatar';
import { NotificationBell } from './NotificationBell';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/categories', label: 'Categories', icon: Tags },
];

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/logo.png" alt="" className="h-9 w-9 object-contain dark:invert" />
      <span className="text-lg font-semibold tracking-tight">Stockroom</span>
    </div>
  );
}

// Avatar button that opens a small menu: profile and sign out.
function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="ml-1 flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-sunken">
        <Avatar src={user?.avatarUrl} name={user?.name} className="h-9 w-9 text-sm ring-2 ring-surface" />
        <ChevronDown className={cx('h-4 w-4 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] animate-pop-in overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
          <div className="flex items-center gap-3 border-b border-line p-4">
            <Avatar src={user?.avatarUrl} name={user?.name} className="h-11 w-11 text-base" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <div className="p-1.5">
            <Link role="menuitem" to="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-sunken"><UserRound className="h-4 w-4 text-muted" />Profile &amp; settings</Link>
            <button role="menuitem" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-danger hover:bg-danger-soft"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}

function HeaderActions() {
  const { theme, toggle } = useTheme();
  return (
    <div className="flex items-center gap-1">
      <button onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="rounded-xl p-2 text-muted transition-colors hover:bg-sunken hover:text-ink">
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
      <NotificationBell />
      <UserMenu />
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-30 flex items-center justify-between border-b border-line px-4 py-2.5 lg:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          <HeaderActions />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl p-2 hover:bg-sunken"><Menu className="h-5 w-5" /></button>
        </div>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-ink/45 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={cx(
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-surface px-4 py-5 transition-transform duration-300 lg:translate-x-0',
        open ? 'translate-x-0 shadow-pop' : '-translate-x-full',
      )}>
        <div className="mb-8 flex items-center justify-between px-2">
          <Brand />
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-1.5 hover:bg-sunken lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">Manage</p>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cx(
              'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
              isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-muted hover:bg-sunken hover:text-ink',
            )}>
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary" />}
                  <Icon className="h-[18px] w-[18px]" />{label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <Link to="/profile" className="flex items-center gap-3 rounded-2xl border border-line bg-bg/60 p-3 transition-colors hover:bg-sunken">
          <Avatar src={user?.avatarUrl} name={user?.name} className="h-10 w-10 text-sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-muted">View profile</p>
          </div>
        </Link>
      </aside>

      <main className="px-4 py-6 sm:px-8 lg:pl-72 lg:pr-10 lg:pt-4">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 hidden justify-end lg:flex"><HeaderActions /></div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
