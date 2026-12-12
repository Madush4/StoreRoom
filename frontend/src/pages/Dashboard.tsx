import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowRight, PackageOpen, PackageX, Package, Plus, Tags, type LucideIcon } from 'lucide-react';
import { productService } from '../services/productService';
import { useAuth } from '../context/AuthContext';
import { useStats } from '../context/StatsContext';
import { useToast } from '../context/ToastContext';
import { chartColors, useTheme } from '../context/ThemeContext';
import { errorMessage } from '../lib/http';
import { money, moneyWhole, timeAgo } from '../lib/format';
import { Badge, Button, Card, EmptyState, ErrorNotice, Skeleton } from '../components/ui';
import { CategoryChip, CategoryTile, catSlot } from '../components/Category';
import { ProductImage } from '../components/ProductImage';

const Panel = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <Card className="flex h-full flex-col p-5 sm:p-6">
    <div className="mb-4 flex items-baseline justify-between gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
    {children}
  </Card>
);

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

function StatTile({ icon: Icon, label, value, hint, slot }: { icon: LucideIcon; label: string; value: number; hint: string; slot: number }) {
  return (
    <div style={{ animationDelay: `${slot * 50}ms` }} className="animate-fade-up rounded-2xl border border-line bg-surface p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ color: `rgb(var(--cat-${slot}))`, backgroundColor: `rgb(var(--cat-${slot}-soft))` }}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-3xl font-semibold leading-none tabular-nums tracking-tight">{value}</p>
          <p className="mt-1 text-sm text-muted">{label}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">{hint}</p>
    </div>
  );
}

export default function Dashboard() {
  const toast = useToast();
  const { user } = useAuth();
  const { theme } = useTheme();
  const { stats, error, refresh } = useStats();
  const colors = chartColors(theme);
  const [busyId, setBusyId] = useState<number | null>(null);

  const restock = async (id: number, name: string) => {
    setBusyId(id);
    try {
      await productService.adjustStock(id, { delta: 10 });
      toast.success(`Added 10 units to ${name}`);
      await refresh();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  if (error && !stats) return <ErrorNotice message={error} onRetry={() => void refresh()} />;
  if (!stats) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52 rounded-3xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const inStock = stats.totalProducts - stats.lowStockCount - stats.outOfStockCount;
  const health = [
    { name: 'In stock', value: inStock, color: colors.primary },
    { name: 'Low stock', value: stats.lowStockCount, color: colors.warn },
    { name: 'Out of stock', value: stats.outOfStockCount, color: colors.danger },
  ];
  const recentProducts = stats.recentActivity.map((a) => a.product).filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i).slice(0, 5);
  const maxCount = Math.max(1, ...stats.categoryBreakdown.map((c) => c.productCount));
  const tooltipStyle = { background: colors.surface, color: colors.ink, border: `1px solid ${colors.grid}`, borderRadius: 8, fontSize: 13 };

  return (
    <div className="space-y-4">
      {/* Greeting + headline number */}
      <section className="relative animate-fade-up overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-[rgb(var(--primary-deep))] p-6 text-on-primary shadow-lift sm:p-8">
        <svg aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 opacity-15" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="100" cy="100" r="95" /><circle cx="100" cy="100" r="70" /><circle cx="100" cy="100" r="45" /><circle cx="100" cy="100" r="20" />
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm opacity-80">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{greeting()}, {user?.name.split(' ')[0]}</h1>
            <p className="mt-2 text-sm opacity-85">
              {stats.lowStockCount + stats.outOfStockCount > 0
                ? `${stats.lowStockCount + stats.outOfStockCount} products need attention today.`
                : 'Everything is stocked and running smoothly.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-on-primary px-4 py-2.5 text-sm font-semibold text-primary shadow-card transition-transform hover:-translate-y-0.5">
                Manage products <ArrowRight className="h-4 w-4" />
              </Link>
              {/* Photos of the products touched most recently */}
              <div className="flex items-center" aria-label="Recently updated products">
                {recentProducts.map((p) => (
                  <ProductImage key={p.id} src={p.imageUrl} name={p.name} categoryId={p.category.id} categoryName={p.category.name}
                    className="-ml-2.5 h-10 w-10 rounded-full ring-2 ring-[rgb(var(--primary-deep))] first:ml-0" />
                ))}
              </div>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm opacity-80">Total inventory value</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">{moneyWhole(stats.totalInventoryValue)}</p>
            <p className="mt-1 text-sm opacity-80">across {stats.totalProducts} products</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={Package} slot={1} label="Products" value={stats.totalProducts} hint={`${inStock} well stocked`} />
        <StatTile icon={Tags} slot={4} label="Categories" value={stats.totalCategories} hint="Organizing your catalog" />
        <StatTile icon={AlertTriangle} slot={2} label="Low stock" value={stats.lowStockCount} hint={`${stats.lowStockThreshold} units or fewer`} />
        <StatTile icon={PackageX} slot={3} label="Out of stock" value={stats.outOfStockCount} hint="Unavailable to customers" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Panel title="Inventory value by category" hint="price × stock">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.categoryBreakdown} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" tickFormatter={(n: number) => `$${Math.round(n / 1000)}k`} stroke={colors.grid} tick={{ fill: colors.text, fontSize: 12 }} />
                  <YAxis type="category" dataKey="name" width={120} stroke={colors.grid} tick={{ fill: colors.text, fontSize: 12 }} />
                  <Tooltip cursor={{ fill: colors.grid, opacity: 0.4 }} formatter={(v: number) => [money(v), 'Value']} contentStyle={tooltipStyle} />
                  <Bar dataKey="inventoryValue" radius={[0, 6, 6, 0]} barSize={20}>
                    {stats.categoryBreakdown.map((c) => <Cell key={c.id} fill={colors.cats[catSlot(c.id) - 1]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
        <div className="lg:col-span-2">
          <Panel title="Stock health" hint={`${stats.totalProducts} products`}>
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={health} dataKey="value" innerRadius={56} outerRadius={80} paddingAngle={3} cornerRadius={4} stroke="none">
                      {health.map((h) => <Cell key={h.name} fill={h.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-semibold tabular-nums">{Math.round((inStock / Math.max(1, stats.totalProducts)) * 100)}%</span>
                  <span className="text-xs text-muted">healthy</span>
                </div>
              </div>
              <ul className="w-full space-y-3 text-sm">
                {health.map((h) => (
                  <li key={h.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: h.color }} />
                    <span className="text-muted">{h.name}</span>
                    <span className="ml-auto font-medium tabular-nums">{h.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Panel title="Products by category">
            <ul className="flex flex-1 flex-col justify-between gap-4">
              {stats.categoryBreakdown.map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <CategoryTile id={c.id} name={c.name} className="h-9 w-9 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm"><span className="truncate font-medium">{c.name}</span><span className="tabular-nums text-muted">{c.productCount}</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sunken">
                      <div className="h-full rounded-full" style={{ width: `${(c.productCount / maxCount) * 100}%`, background: `rgb(var(--cat-${catSlot(c.id)}))` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="lg:col-span-3">
          <Panel title="Needs restocking" hint={`${stats.lowStockThreshold} or fewer`}>
            {stats.lowStockProducts.length === 0 ? (
              <EmptyState icon={<PackageOpen className="h-5 w-5" />} title="Everything is stocked" text="Products at or below the low-stock level will show up here." />
            ) : (
              <ul className="divide-y divide-line">
                {stats.lowStockProducts.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <ProductImage src={p.imageUrl} name={p.name} categoryId={p.category.id} categoryName={p.category.name} className="h-14 w-14 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{p.name}</p>
                      <p className="text-xs text-muted">{p.category.name}</p>
                    </div>
                    <Badge tone={p.stock === 0 ? 'danger' : 'warn'}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</Badge>
                    <Button size="sm" loading={busyId === p.id} onClick={() => restock(p.id, p.name)} aria-label={`Add 10 units to ${p.name}`}><Plus className="h-3.5 w-3.5" />10</Button>
                  </li>
                ))}
              </ul>
            )}
            {stats.lowStockProducts.length > 5 && (
              <Link to="/products?availability=low_stock" className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium text-primary hover:underline">
                View all {stats.lowStockProducts.length} low-stock products <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Recent product activity">
        <ul className="grid gap-x-8 lg:grid-cols-2">
          {stats.recentActivity.map((a) => (
            <li key={`${a.product.id}-${a.at}`} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
              <ProductImage src={a.product.imageUrl} name={a.product.name} categoryId={a.product.category.id} categoryName={a.product.category.name} className="h-12 w-12 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{a.product.name}</p>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                  <span>{a.action === 'created' ? 'Added' : 'Updated'}</span>
                  <CategoryChip id={a.product.category.id} name={a.product.category.name} />
                </div>
              </div>
              <span className="shrink-0 text-xs text-muted">{timeAgo(a.at)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
