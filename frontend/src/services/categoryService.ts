import { http } from '../lib/http';
import type { Category, CategoryInput } from '../types/api';

export const categoryService = {
  list: (signal?: AbortSignal) => http.get<{ data: Category[] }>('/categories', { signal }).then((r) => r.data.data),
  create: (input: CategoryInput) => http.post<{ data: Category }>('/categories', input).then((r) => r.data.data),
  update: (id: number, input: CategoryInput) => http.put<{ data: Category }>(`/categories/${id}`, input).then((r) => r.data.data),
  remove: (id: number) => http.delete(`/categories/${id}`).then(() => undefined),
};
