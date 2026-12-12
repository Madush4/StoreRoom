import { FormEvent, useRef, useState } from 'react';
import { Camera, Check, Eye, EyeOff, KeyRound, Loader2, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { uploadService } from '../services/uploadService';
import { ApiError, errorMessage } from '../lib/http';
import { Avatar } from '../components/Avatar';
import { Button, Card, Field, PageHeader, inputCls } from '../components/ui';

const MAX_BYTES = 3 * 1024 * 1024;

function PhotoCard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!user) return null;

  const save = async (avatarUrl: string | null) => {
    updateUser(await authService.updateProfile({ name: user.name, email: user.email, avatarUrl }));
  };

  const pick = async (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return setError('Use a JPG, PNG, WEBP or GIF image');
    if (file.size > MAX_BYTES) return setError('Image must be 3 MB or smaller');
    setError('');
    setBusy(true);
    try {
      await save(await uploadService.image(file));
      toast.success('Profile photo updated');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const remove = async () => {
    setBusy(true);
    try { await save(null); toast.success('Profile photo removed'); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <Card className="overflow-hidden">
      <div className="h-24 bg-gradient-to-br from-primary to-[rgb(var(--primary-deep))] sm:h-28" />
      <div className="flex flex-wrap items-end gap-5 px-6 pb-6">
        <div className="group relative -mt-12 sm:-mt-14">
          <Avatar src={user.avatarUrl} name={user.name} className="h-24 w-24 text-3xl ring-4 ring-surface sm:h-28 sm:w-28 sm:text-4xl" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Change profile photo"
            className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/45 text-white opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100">
            {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : <Camera className="h-6 w-6" />}
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <div className="min-w-0 flex-1 pt-3">
          <h2 className="truncate text-xl font-semibold tracking-tight">{user.name}</h2>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" loading={busy} onClick={() => fileRef.current?.click()}><Camera className="h-4 w-4" />{user.avatarUrl ? 'Change photo' : 'Upload photo'}</Button>
          {user.avatarUrl && <Button size="sm" variant="ghost" disabled={busy} onClick={remove}><Trash2 className="h-4 w-4" />Remove</Button>}
        </div>
        <p className={error ? 'w-full text-xs text-danger' : 'w-full text-xs text-muted'} role={error ? 'alert' : undefined}>{error || 'JPG, PNG, WEBP or GIF, up to 3 MB. Square photos look best.'}</p>
      </div>
    </Card>
  );
}

function DetailsCard() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [saving, setSaving] = useState(false);
  if (!user) return null;
  const dirty = name.trim() !== user.name || email.trim() !== user.email;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (name.trim().length < 2) found.name = 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) found.email = 'Enter a valid email';
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      updateUser(await authService.updateProfile({ name: name.trim(), email: email.trim() }));
      toast.success('Profile saved');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DUPLICATE') setErrors({ email: 'Another account already uses this email' });
      else if (err instanceof ApiError && err.details?.length) setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary"><UserRound className="h-5 w-5" /></span>
        <div><h2 className="font-semibold">Personal details</h2><p className="text-sm text-muted">Your name and the email you sign in with.</p></div>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" error={errors.name}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email}><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></Field>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" disabled={!dirty || saving} onClick={() => { setName(user.name); setEmail(user.email); setErrors({}); }}>Reset</Button>
          <Button type="submit" variant="primary" loading={saving} disabled={!dirty}><Check className="h-4 w-4" />Save changes</Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [v, setV] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const type = show ? 'text' : 'password';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!v.current) found.current = 'Enter your current password';
    if (v.next.length < 8) found.next = 'New password must be at least 8 characters';
    if (v.confirm !== v.next) found.confirm = 'Passwords do not match';
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await authService.changePassword(v.current, v.next);
      setV({ current: '', next: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'WRONG_PASSWORD') setErrors({ current: err.message });
      else if (err instanceof ApiError && err.code === 'SAME_PASSWORD') setErrors({ next: err.message });
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warn-soft text-warn"><KeyRound className="h-5 w-5" /></span>
        <div className="flex-1"><h2 className="font-semibold">Password</h2><p className="text-sm text-muted">Use at least 8 characters.</p></div>
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide passwords' : 'Show passwords'} className="rounded-lg p-2 text-muted hover:bg-sunken hover:text-ink">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Current password" error={errors.current}><input className={inputCls} type={type} autoComplete="current-password" value={v.current} onChange={set('current')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" error={errors.next}><input className={inputCls} type={type} autoComplete="new-password" value={v.next} onChange={set('next')} /></Field>
          <Field label="Confirm new password" error={errors.confirm}><input className={inputCls} type={type} autoComplete="new-password" value={v.confirm} onChange={set('confirm')} /></Field>
        </div>
        <div className="flex justify-end pt-1"><Button type="submit" variant="primary" loading={saving}>Update password</Button></div>
      </form>
    </Card>
  );
}

export default function Profile() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile & settings" subtitle="Manage how you appear and how you sign in." />
      <div className="space-y-5 [&>*]:animate-fade-up">
        <PhotoCard />
        <DetailsCard />
        <PasswordCard />
      </div>
    </div>
  );
}
