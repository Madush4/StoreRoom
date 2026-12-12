import { FormEvent, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { ApiError, errorMessage } from '../lib/http';
import { productService } from '../services/productService';
import { uploadService } from '../services/uploadService';
import { useToast } from '../context/ToastContext';
import type { Category, Product, ProductInput } from '../types/api';
import { Button, Field, inputCls } from './ui';
import { ProductImage } from './ProductImage';

type Errors = Partial<Record<'name' | 'price' | 'stock' | 'categoryId' | 'description' | 'imageUrl', string>>;

export function ProductForm({ product, categories, onSaved, onCancel }: {
  product?: Product; categories: Category[]; onSaved: (p: Product) => void; onCancel: () => void;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [v, setV] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '0',
    categoryId: product ? String(product.categoryId) : '',
    imageUrl: product?.imageUrl ?? null as string | null,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  // Client-side validation mirrors the backend's zod rules, so users get instant feedback.
  const validate = (): Errors => {
    const e: Errors = {};
    if (v.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!v.categoryId) e.categoryId = 'Select a category';
    const price = Number(v.price);
    if (v.price.trim() === '' || Number.isNaN(price) || price <= 0) e.price = 'Enter a price greater than 0';
    const stock = Number(v.stock);
    if (v.stock.trim() === '' || !Number.isInteger(stock) || stock < 0) e.stock = 'Stock must be a whole number, 0 or more';
    return e;
  };

  const pickImage = async (file?: File) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return setErrors((s) => ({ ...s, imageUrl: 'Use a JPG, PNG, WEBP or GIF image' }));
    if (file.size > 3 * 1024 * 1024) return setErrors((s) => ({ ...s, imageUrl: 'Image must be 3 MB or smaller' }));
    setErrors((s) => ({ ...s, imageUrl: undefined }));
    setUploading(true);
    try {
      const url = await uploadService.image(file);
      setV((s) => ({ ...s, imageUrl: url }));
    } catch (e) {
      setErrors((s) => ({ ...s, imageUrl: errorMessage(e) }));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    const input: ProductInput = {
      name: v.name.trim(),
      description: v.description.trim(),
      price: Number(v.price),
      stock: Number(v.stock),
      categoryId: Number(v.categoryId),
      imageUrl: v.imageUrl,
    };
    setSaving(true);
    try {
      onSaved(product ? await productService.update(product.id, input) : await productService.create(input));
    } catch (err) {
      if (err instanceof ApiError && err.code === 'DUPLICATE') setErrors({ name: 'A product with this name already exists' });
      else if (err instanceof ApiError && err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])) as Errors);
      } else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex items-center gap-4">
        <ProductImage src={v.imageUrl} name={v.name || 'Product'} categoryId={Number(v.categoryId) || 0} categoryName={categories.find((c) => String(c.id) === v.categoryId)?.name ?? ''} className="h-24 w-24 rounded-xl" />
        <div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" id="product-image" onChange={(e) => pickImage(e.target.files?.[0])} />
          <div className="flex gap-2">
            <Button type="button" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}><ImagePlus className="h-4 w-4" />{v.imageUrl ? 'Replace image' : 'Upload image'}</Button>
            {v.imageUrl && <Button type="button" size="sm" variant="ghost" onClick={() => setV((s) => ({ ...s, imageUrl: null }))}><Trash2 className="h-4 w-4" />Remove</Button>}
          </div>
          <p className={errors.imageUrl ? 'mt-1.5 text-xs text-danger' : 'mt-1.5 text-xs text-muted'}>{errors.imageUrl ?? 'JPG, PNG, WEBP or GIF, up to 3 MB'}</p>
        </div>
      </div>
      <Field label="Name" error={errors.name}><input className={inputCls} value={v.name} onChange={set('name')} autoFocus /></Field>
      <Field label="Category" error={errors.categoryId}>
        <select className={inputCls} value={v.categoryId} onChange={set('categoryId')}>
          <option value="">Select a category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Price (USD)" error={errors.price}><input className={inputCls} inputMode="decimal" value={v.price} onChange={set('price')} placeholder="0.00" /></Field>
        <Field label="Stock" error={errors.stock}><input className={inputCls} inputMode="numeric" value={v.stock} onChange={set('stock')} /></Field>
      </div>
      <Field label="Description" error={errors.description}><textarea className={inputCls} rows={3} value={v.description} onChange={set('description')} /></Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving} disabled={uploading}>{product ? 'Save changes' : 'Add product'}</Button>
      </div>
    </form>
  );
}
