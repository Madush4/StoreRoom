import { useEffect, useState } from 'react';
import { cx } from './ui';

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'A';

// Profile photo, or the person's initials on a green gradient when there is no photo (or it fails to load).
export function Avatar({ src, name, className }: { src?: string | null; name?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <span className={cx('relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-[rgb(var(--primary-deep))] font-semibold text-on-primary', className ?? 'h-9 w-9 text-sm')}>
      {src && !failed ? (
        <img src={src} alt={name ?? 'Profile photo'} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
