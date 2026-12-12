import { z } from 'zod';

const emptyToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);

export const idParam = z.object({ id: z.coerce.number().int().positive() });

export const loginBody = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const profileBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Enter a valid email'),
  avatarUrl: z.preprocess(emptyToNull, z.string().trim().max(500).nullable().optional()),
});

export const passwordBody = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

export const categoryBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  description: z.preprocess(emptyToNull, z.string().trim().max(500).nullable().optional()),
});

export const productBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  description: z.preprocess(emptyToNull, z.string().trim().max(2000).nullable().optional()),
  price: z.coerce.number({ invalid_type_error: 'Price must be a number' }).positive('Price must be greater than 0').max(9_999_999),
  stock: z.coerce.number().int('Stock must be a whole number').min(0, 'Stock cannot be negative').max(1_000_000),
  categoryId: z.coerce.number().int().positive('Select a category'),
  imageUrl: z.preprocess(emptyToNull, z.string().trim().max(500).nullable().optional()),
});

export const stockBody = z
  .object({
    quantity: z.coerce.number().int().min(0).optional(),
    delta: z.coerce.number().int().optional(),
  })
  .refine((b) => (b.quantity === undefined) !== (b.delta === undefined), {
    message: 'Provide exactly one of "quantity" or "delta"',
  });

export const productQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  availability: z.enum(['in_stock', 'low_stock', 'out_of_stock']).optional(),
  sortBy: z.enum(['name', 'price', 'stock', 'createdAt', 'updatedAt']).default('updatedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const categoryQuery = z.object({ search: z.string().trim().optional() });
