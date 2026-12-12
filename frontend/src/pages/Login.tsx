import { FormEvent, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/http';
import { Brand } from '../components/Layout';
import { BarChart3, BellRing, Eye, EyeOff, Headphones, Package, Shirt, Sparkles, TrendingUp } from 'lucide-react';
import { Button, Field, inputCls } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError('Enter your email and password');
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary to-[rgb(var(--primary-deep))] p-12 text-on-primary lg:flex">
        <svg aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-[28rem] w-[28rem] opacity-15" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="100" cy="100" r="95" /><circle cx="100" cy="100" r="70" /><circle cx="100" cy="100" r="45" /><circle cx="100" cy="100" r="20" />
        </svg>
        <div className="relative flex items-center gap-2.5">
          <img src="/logo.png" alt="" className="h-9 w-9 object-contain invert" />
          <span className="text-lg font-semibold tracking-tight">Stockroom</span>
        </div>
        <div className="relative">
          {/* Floating preview cards give the panel some life */}
          <div className="relative mb-10 h-56 max-w-md" aria-hidden>
            <div className="absolute left-0 top-2 w-60 animate-fade-up rounded-2xl bg-on-primary/15 p-4 shadow-pop backdrop-blur-md [animation-delay:100ms]">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-on-primary/20"><Headphones className="h-5 w-5" /></span>
                <div><p className="text-sm font-semibold">Studio Headphones</p><p className="text-xs opacity-75">42 in stock</p></div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-on-primary/20"><div className="h-full w-4/5 rounded-full bg-on-primary/80" /></div>
            </div>
            <div className="absolute right-0 top-16 w-56 animate-fade-up rounded-2xl bg-on-primary/15 p-4 shadow-pop backdrop-blur-md [animation-delay:250ms]">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-on-primary/20"><Shirt className="h-5 w-5" /></span>
                <div><p className="text-sm font-semibold">Merino Sweater</p><p className="text-xs opacity-75">Only 6 left</p></div>
              </div>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-on-primary/20 px-2.5 py-0.5 text-xs font-medium"><span className="h-1.5 w-1.5 rounded-full bg-current" />Low stock</span>
            </div>
            <div className="absolute bottom-0 left-8 flex animate-fade-up items-center gap-3 rounded-2xl bg-on-primary/15 px-4 py-3 shadow-pop backdrop-blur-md [animation-delay:400ms]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-on-primary/20"><TrendingUp className="h-4 w-4" /></span>
              <div><p className="text-xs opacity-75">Inventory value</p><p className="text-lg font-semibold tabular-nums leading-tight">$24,860</p></div>
              <Sparkles className="ml-2 h-4 w-4 opacity-70" />
            </div>
          </div>
          <p className="max-w-md text-3xl font-semibold leading-snug tracking-tight">Know what is on the shelf, what is running low, and what it is worth.</p>
          <ul className="mt-8 space-y-4 text-sm">
            {[[Package, 'Products with photos, categories and live stock counts'], [BellRing, 'Alerts the moment something runs low'], [BarChart3, 'Inventory value and stock health at a glance']].map(([Icon, text]) => {
              const I = Icon as typeof Package;
              return <li key={text as string} className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-on-primary/15"><I className="h-4 w-4" /></span>{text as string}</li>;
            })}
          </ul>
        </div>
        <p className="relative text-sm opacity-60">Store admin</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} noValidate className="w-full max-w-sm animate-fade-up">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Sign in to manage your store.</p>
          <div className="space-y-4">
            <Field label="Email"><input className={inputCls} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
            <Field label="Password">
              <div className="relative">
                <input className={`${inputCls} pr-11`} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:text-ink">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{error}</p>}
          <Button type="submit" variant="primary" loading={loading} className="mt-6 w-full py-3">Sign in</Button>
        </form>
      </div>
    </div>
  );
}
