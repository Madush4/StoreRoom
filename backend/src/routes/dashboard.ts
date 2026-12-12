import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { ok } from '../utils/respond';
import { shape } from './products';

export const dashboardRouter = Router();
const include = { category: { select: { id: true, name: true } } } as const;

dashboardRouter.get('/stats', async (_req, res) => {
  const t = env.lowStockThreshold;
  const [totalProducts, totalCategories, valueRows, lowStockCount, outOfStockCount, lowStock, recent, breakdown] =
    await Promise.all([
      prisma.product.count(),
      prisma.category.count(),
      prisma.$queryRaw<{ total: unknown }[]>`SELECT COALESCE(SUM("price" * "stock"), 0) AS total FROM "Product"`,
      prisma.product.count({ where: { stock: { gt: 0, lte: t } } }),
      prisma.product.count({ where: { stock: 0 } }),
      prisma.product.findMany({ where: { stock: { lte: t } }, include, orderBy: { stock: 'asc' }, take: 8 }),
      prisma.product.findMany({ include, orderBy: { updatedAt: 'desc' }, take: 8 }),
      prisma.$queryRaw<{ id: number; name: string; productCount: number; inventoryValue: unknown }[]>`
        SELECT c."id", c."name", COUNT(p."id")::int AS "productCount",
               COALESCE(SUM(p."price" * p."stock"), 0) AS "inventoryValue"
        FROM "Category" c LEFT JOIN "Product" p ON p."categoryId" = c."id"
        GROUP BY c."id", c."name" ORDER BY "inventoryValue" DESC`,
    ]);

  ok(res, {
    totalProducts,
    totalCategories,
    totalInventoryValue: Number(valueRows[0]?.total ?? 0),
    lowStockThreshold: t,
    lowStockCount,
    outOfStockCount,
    lowStockProducts: lowStock.map(shape),
    recentActivity: recent.map((p) => ({
      action: p.updatedAt.getTime() - p.createdAt.getTime() < 1000 ? 'created' : 'updated',
      at: p.updatedAt,
      product: shape(p),
    })),
    categoryBreakdown: breakdown.map((b) => ({ ...b, inventoryValue: Number(b.inventoryValue) })),
  });
});
