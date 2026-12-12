// Reusable types that mirror the backend's JSON responses exactly.

export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface ApiSuccess<T, M = undefined> { success: true; data: T; meta?: M }
export interface FieldIssue { field: string; message: string }
export interface ApiErrorBody { success: false; error: { code: string; message: string; details?: FieldIssue[] } }

export interface AuthUser { id: number; email: string; name: string; avatarUrl: string | null }
export interface ProfileInput { name: string; email: string; avatarUrl?: string | null }
export interface LoginResult { token: string; user: AuthUser }

export interface CategoryRef { id: number; name: string }
export interface Category {
  id: number; name: string; description: string | null; productCount: number; createdAt: string; updatedAt: string;
}
export interface CategoryInput { name: string; description?: string }

export interface Product {
  id: number; name: string; description: string | null; price: number; stock: number;
  imageUrl: string | null; categoryId: number; category: CategoryRef; createdAt: string; updatedAt: string;
}
export interface ProductInput {
  name: string; description?: string; price: number; stock: number; categoryId: number; imageUrl?: string | null;
}
export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock';
export type SortField = 'name' | 'price' | 'stock' | 'createdAt' | 'updatedAt';
export interface ProductQuery {
  page?: number; limit?: number; search?: string; categoryId?: number;
  availability?: Availability; sortBy?: SortField; order?: 'asc' | 'desc';
}
export type StockChange = { quantity: number; delta?: never } | { delta: number; quantity?: never };

export interface DashboardStats {
  totalProducts: number; totalCategories: number; totalInventoryValue: number;
  lowStockThreshold: number; lowStockCount: number; outOfStockCount: number;
  lowStockProducts: Product[];
  recentActivity: { action: 'created' | 'updated'; at: string; product: Product }[];
  categoryBreakdown: { id: number; name: string; productCount: number; inventoryValue: number }[];
}
