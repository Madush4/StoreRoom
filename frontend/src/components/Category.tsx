import type { CSSProperties } from 'react';
import { BookOpen, CookingPot, Dumbbell, Headphones, Shirt, Sparkles, Tag, type LucideIcon } from 'lucide-react';
import { cx } from './ui';

// Every category gets one of six muted colors, so a category looks the same on every page.
export const catSlot = (id: number) => ((((id - 1) % 6) + 6) % 6) + 1;
export const catStyle = (id: number): CSSProperties => ({
  color: `rgb(var(--cat-${catSlot(id)}))`,
  backgroundColor: `rgb(var(--cat-${catSlot(id)}-soft))`,
});

export function categoryIcon(name: string): LucideIcon {
  const n = name.toLowerCase();
  if (/electr|tech|audio|gadget/.test(n)) return Headphones;
  if (/home|kitchen|furnit/.test(n)) return CookingPot;
  if (/fashion|cloth|apparel|wear/.test(n)) return Shirt;
  if (/sport|outdoor|fitness/.test(n)) return Dumbbell;
  if (/beauty|care|skin/.test(n)) return Sparkles;
  if (/book|station|office/.test(n)) return BookOpen;
  return Tag;
}

export function CategoryChip({ id, name }: { id: number; name: string }) {
  const Icon = categoryIcon(name);
  return (
    <span style={catStyle(id)} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium">
      <Icon className="h-3 w-3" />{name}
    </span>
  );
}

export function CategoryTile({ id, name, className }: { id: number; name: string; className?: string }) {
  const Icon = categoryIcon(name);
  return (
    <div style={catStyle(id)} aria-hidden className={cx('flex items-center justify-center', className)}>
      <Icon className="h-[40%] w-[40%] max-h-12 max-w-12" strokeWidth={1.75} />
    </div>
  );
}
