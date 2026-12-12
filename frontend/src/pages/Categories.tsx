import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { categoryService } from '../services/categoryService';
import { useToast } from '../context/ToastContext';
import { useStats } from '../context/StatsContext';
import { CategoryTile } from '../components/Category';
import { ApiError, errorMessage } from '../lib/http';
import type { Category } from '../types/api';
import { Button, ConfirmDialog, EmptyState, ErrorNotice, Field, Modal, PageHeader, Spinner, inputCls } from '../components/ui';

function CategoryForm({ category, onSaved, onCancel }: { category?: Category; onSaved: (c: Category) => void; onCancel: () => void }) {
  const toast = useToast();
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setNameError('Name must be at least 2 characters');
    setNameError('');
    setSaving(true);
    try {
      const input = { name: name.trim(), description: description.trim() };
      onSaved(category ? await categoryService.update(category.id, input) : await categoryService.create(input));
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DUPLICATE') setNameError('A category with this name already exists');
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Name" error={nameError}><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
      <Field label="Description"><textarea className={inputCls} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>{category ? 'Save changes' : 'Add category'}</Button>
      </div>
    </form>
  );
}

export default function Categories() {
  const toast = useToast();
  const { refreshSoon } = useStats();
  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((signal?: AbortSignal) => {
    setError('');
    categoryService.list(signal).then(setItems).catch((e) => { if (e?.name !== 'CanceledError') setError(errorMessage(e)); });
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await categoryService.remove(deleting.id);
      toast.success(`Deleted ${deleting.name}`);
      setDeleting(null);
      load();
      refreshSoon();
    } catch (e) {
      toast.error(errorMessage(e)); // e.g. "Cannot delete: 4 product(s) use this category"
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Categories" subtitle="Group products so they are easy to find."
        action={<Button variant="primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add category</Button>} />

      <div className="rounded-xl border border-line bg-surface">
        {error ? (
          <div className="p-4"><ErrorNotice message={error} onRetry={() => load()} /></div>
        ) : !items ? (
          <div className="flex justify-center py-16"><Spinner className="h-6 w-6" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={<Tags className="h-5 w-5" />} title="No categories yet" text="Create a category before adding products."
            action={<Button variant="primary" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add category</Button>} />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((c) => (
              <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                <CategoryTile id={c.id} name={c.name} className="h-11 w-11 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.name}</p>
                  <p className="truncate text-sm text-muted">{c.description || 'No description'}</p>
                </div>
                <p className="shrink-0 text-sm text-muted tabular-nums">{c.productCount} {c.productCount === 1 ? 'product' : 'products'}</p>
                <div className="flex shrink-0 gap-1">
                  <Button size="sm" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => setDeleting(c)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Add category' : 'Edit category'} onClose={() => setEditing(null)}>
          <CategoryForm category={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)}
            onSaved={(c) => { toast.success(editing === 'new' ? `Added ${c.name}` : `Saved ${c.name}`); setEditing(null); load(); refreshSoon(); }} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog title="Delete category" confirmLabel="Delete category" loading={busy}
          message={<>Delete <strong className="text-ink">{deleting.name}</strong>? Categories that still have products cannot be deleted.</>}
          onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </>
  );
}
