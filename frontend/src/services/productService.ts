import { http } from '../lib/http';
import type { PageMeta, Product, ProductInput, ProductQuery, StockChange } from '../types/api';

export const productService = {
  list: (query: ProductQuery, signal?: AbortSignal) =>
    http
      .get<{ data: Product[]; meta: PageMeta }>('/products', { params: query, signal })
      .then((r) => ({ items: r.data.data, meta: r.data.meta })),
  create: (input: ProductInput) => http.post<{ data: Product }>('/products', input).then((r) => r.data.data),
  update: (id: number, input: ProductInput) => http.put<{ data: Product }>(`/products/${id}`, input).then((r) => r.data.data),
  adjustStock: (id: number, change: StockChange) =>
    http.patch<{ data: Product }>(`/products/${id}/stock`, change).then((r) => r.data.data),
  remove: (id: number) => http.delete(`/products/${id}`).then(() => undefined),
};
