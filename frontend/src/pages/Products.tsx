import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { LayoutGrid, List, Minus, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { useStats } from '../context/StatsContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { errorMessage } from '../lib/http';
import { LOW_STOCK, money, timeAgo } from '../lib/format';
import type { Availability, Category, PageMeta, Product, SortField } from '../types/api';
import { Badge, Button, ConfirmDialog, EmptyState, ErrorNotice, Modal, PageHeader, Pagination, Skeleton, cx, inputCls } from '../components/ui';
import { ProductForm } from '../components/ProductForm';
import { ProductImage } from '../components/ProductImage';
import { CategoryChip } from '../components/Category';

type View = 'grid' | 'table';
const sortOptions: { value: string; label: string; sortBy: SortField; order: 'asc' | 'desc' }[] = [
  { value: 'updated', label: 'Recently updated', sortBy: 'updatedAt', order: 'desc' },
  { value: 'name', label: 'Name A–Z', sortBy: 'name', order: 'asc' },
  { value: 'price-asc', label: 'Price: low to high', sortBy: 'price', order: 'asc' },
  { value: 'price-desc', label: 'Price: high to low', sortBy: 'price', order: 'desc' },
  { value: 'stock', label: 'Stock: lowest first', sortBy: 'stock', order: 'asc' },
];

const stockBadge = (stock: number) =>
  stock === 0 ? <Badge tone="danger">Out of stock</Badge> : stock <= LOW_STOCK ? <Badge tone="warn">Low stock</Badge> : <Badge tone="ok">In stock</Badge>;

export default function Products() {
  const toast = useToast();
  const { refreshSoon } = useStats();
  const [params] = useSearchParams();
  const [view, setView] = useState<View>(() => (localStorage.getItem('products_view') === 'table' ? 'table' : 'grid'));
  const pageSize = view === 'grid' ? 12 : 10;

  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [availability, setAvailability] = useState(params.get('availability') ?? '');
  const [sort, setSort] = useState('updated');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  // The notification bell links here with ?availability=low_stock
  useEffect(() => { setAvailability(params.get('availability') ?? ''); setPage(1); }, [params]);

  const [data, setData] = useState<{ items: Product[]; meta: PageMeta } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => { setReloadKey((k) => k + 1); refreshSoon(); }, [refreshSoon]);

  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    categoryService.list().then(setCategories).catch((e) => toast.error(errorMessage(e)));
  }, [toast]);

  useEffect(() => {
    const ctrl = new AbortController();
    const s = sortOptions.find((o) => o.value === sort)!;
    setLoading(true);
    setError('');
    productService
      .list({
        page, limit: pageSize,
        search: debouncedSearch || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        availability: (availability || undefined) as Availability | undefined,
        sortBy: s.sortBy, order: s.order,
      }, ctrl.signal)
      .then(setData)
      .catch((e) => { if (!axios.isCancel(e)) setError(errorMessage(e)); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [page, pageSize, debouncedSearch, categoryId, availability, sort, reloadKey]);

  const filter = <T,>(setter: (v: T) => void) => (v: T) => { setter(v); setPage(1); };
  const changeView = (v: View) => { setView(v); setPage(1); localStorage.setItem('products_view', v); };
  const items = data?.items ?? [];
  const filtered = Boolean(debouncedSearch || categoryId || availability);

  const adjust = async (p: Product, delta: number) => {
    setBusyId(p.id);
    try {
      const updated = await productService.adjustStock(p.id, { delta });
      setData((d) => d && { ...d, items: d.items.map((i) => (i.id === updated.id ? updated : i)) });
      refreshSoon();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await productService.remove(deleting.id);
      toast.success(`Deleted ${deleting.name}`);
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setDeletingBusy(false);
    }
  };

  const stepper = (p: Product) => (
    <div className="flex items-center gap-1.5">
      <button aria-label={`Decrease stock of ${p.name}`} disabled={busyId === p.id || p.stock === 0} onClick={() => adjust(p, -1)} className="rounded-lg border border-line p-1 transition-colors hover:bg-sunken active:scale-90 disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button>
      <span className="w-8 text-center text-sm tabular-nums">{p.stock}</span>
      <button aria-label={`Increase stock of ${p.name}`} disabled={busyId === p.id} onClick={() => adjust(p, 1)} className="rounded-lg border border-line p-1 transition-colors hover:bg-sunken active:scale-90 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
  const actions = (p: Product) => (
    <div className="flex gap-1">
      <Button size="sm" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></Button>
      <Button size="sm" variant="ghost" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}><Trash2 className="h-4 w-4" /></Button>
    </div>
  );

  const card = (p: Product, i: number) => (
    <article key={p.id} style={{ animationDelay: `${Math.min(i, 11) * 40}ms` }}
      className="group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        <ProductImage src={p.imageUrl} name={p.name} categoryId={p.category.id} categoryName={p.category.name}
          className="aspect-[4/3] w-full" imgClassName={cx('group-hover:scale-105', p.stock === 0 && 'grayscale-[60%]')} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
        <div className="absolute left-3 top-3 rounded-full bg-surface/90 shadow-card backdrop-blur">{stockBadge(p.stock)}</div>
        <div className="absolute right-3 top-3 flex gap-1.5 opacity-100 transition-opacity focus-within:opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
          <button aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)} className="rounded-full bg-surface/90 p-2 text-ink shadow-card backdrop-blur transition-colors hover:bg-surface hover:text-primary"><Pencil className="h-4 w-4" /></button>
          <button aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)} className="rounded-full bg-surface/90 p-2 text-ink shadow-card backdrop-blur transition-colors hover:bg-surface hover:text-danger"><Trash2 className="h-4 w-4" /></button>
        </div>
        <span className="absolute bottom-3 right-3 rounded-full bg-surface/95 px-3 py-1 text-sm font-semibold tabular-nums shadow-card backdrop-blur">{money(p.price)}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div><CategoryChip id={p.category.id} name={p.category.name} /></div>
        <h3 className="mt-2.5 line-clamp-2 font-semibold leading-snug">{p.name}</h3>
        <p className="mb-4 mt-1 line-clamp-2 text-sm text-muted">{p.description || 'No description yet.'}</p>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3.5">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Stock</span>
          {stepper(p)}
        </div>
      </div>
    </article>
  );

  return (
    <>
      <PageHeader title="Products" subtitle="Add, edit and track everything you sell."
        action={<Button variant="primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add product</Button>} />

      <div className="rounded-3xl border border-line bg-surface shadow-card">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input className={`${inputCls} pl-9`} placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => filter(setSearch)(e.target.value)} />
          </div>
          <select className={inputCls} aria-label="Category" value={categoryId} onChange={(e) => filter(setCategoryId)(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className={inputCls} aria-label="Availability" value={availability} onChange={(e) => filter(setAvailability)(e.target.value)}>
            <option value="">Any availability</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
          <select className={inputCls} aria-label="Sort" value={sort} onChange={(e) => filter(setSort)(e.target.value)}>
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="flex rounded-xl border border-line bg-bg/60 p-0.5" role="group" aria-label="View">
            {([['grid', LayoutGrid, 'Grid view'], ['table', List, 'Table view']] as const).map(([v, Icon, label]) => (
              <button key={v} onClick={() => changeView(v)} aria-label={label} aria-pressed={view === v}
                className={cx('rounded-lg p-2 transition-colors', view === v ? 'bg-surface text-primary shadow-card' : 'text-muted hover:text-ink')}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="p-4"><ErrorNotice message={error} onRetry={reload} /></div>
        ) : loading && !data ? (
          <div className={view === 'grid' ? 'grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'space-y-3 p-4'}>
            {Array.from({ length: view === 'grid' ? 8 : 5 }, (_, i) => view === 'grid' ? (
              <div key={i} className="overflow-hidden rounded-2xl border border-line">
                <Skeleton className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-2.5 p-4"><Skeleton className="h-5 w-24 rounded-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-3 w-full" /><Skeleton className="mt-4 h-8 w-full" /></div>
              </div>
            ) : <Skeleton key={i} className="h-14" />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={<Package className="h-5 w-5" />}
            title={filtered ? 'No products match' : 'No products yet'}
            text={filtered ? 'Try a different search or clear the filters.' : 'Add your first product to start tracking stock.'}
            action={!filtered && <Button variant="primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add product</Button>} />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            {view === 'grid' ? (
              <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {items.map((p, i) => card(p, i))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="text-muted">
                    <tr className="border-b border-line">
                      <th className="px-4 py-3 font-medium">Product</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">Stock</th>
                      <th className="px-4 py-3 font-medium">Updated</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {items.map((p) => (
                      <tr key={p.id} className="hover:bg-sunken/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ProductImage src={p.imageUrl} name={p.name} categoryId={p.category.id} categoryName={p.category.name} className="h-12 w-12 rounded-xl" />
                            <div className="min-w-0">
                              <p className="truncate font-medium">{p.name}</p>
                              <div className="mt-0.5"><CategoryChip id={p.category.id} name={p.category.name} /></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{money(p.price)}</td>
                        <td className="px-4 py-3"><div className="flex items-center gap-3">{stepper(p)}{stockBadge(p.stock)}</div></td>
                        <td className="px-4 py-3 text-muted">{timeAgo(p.updatedAt)}</td>
                        <td className="px-4 py-3"><div className="flex justify-end">{actions(p)}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {data && <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} limit={data.meta.limit} onChange={setPage} />}
          </div>
        )}
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Add product' : 'Edit product'} onClose={() => setEditing(null)}>
          <ProductForm product={editing === 'new' ? undefined : editing} categories={categories}
            onCancel={() => setEditing(null)}
            onSaved={(p) => { toast.success(editing === 'new' ? `Added ${p.name}` : `Saved ${p.name}`); setEditing(null); reload(); }} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title="Delete product" confirmLabel="Delete product" loading={deletingBusy}
          message={<>Delete <strong className="text-ink">{deleting.name}</strong>? This cannot be undone.</>}
          onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </>
  );
}
