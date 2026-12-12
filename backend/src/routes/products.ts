import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { idParam, productBody, productQuery, stockBody } from '../schemas';
import { AppError } from '../utils/AppError';
import { ok } from '../utils/respond';

export const productsRouter = Router();
const include = { category: { select: { id: true, name: true } } } as const;
type Row = Prisma.ProductGetPayload<{ include: typeof include }>;
export const shape = (p: Row) => ({ ...p, price: Number(p.price) });

const assertCategory = async (categoryId: number) => {
  const exists = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!exists) throw new AppError(422, 'CATEGORY_NOT_FOUND', `Category ${categoryId} does not exist`);
};

productsRouter.get('/', async (req, res) => {
  const q = productQuery.parse(req.query);
  const where: Prisma.ProductWhereInput = {
    ...(q.search && {
      OR: [
        { name: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
      ],
    }),
    ...(q.categoryId && { categoryId: q.categoryId }),
    ...(q.availability === 'in_stock' && { stock: { gt: 0 } }),
    ...(q.availability === 'low_stock' && { stock: { gt: 0, lte: env.lowStockThreshold } }),
    ...(q.availability === 'out_of_stock' && { stock: 0 }),
  };
  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include,
      orderBy: { [q.sortBy]: q.order } as Prisma.ProductOrderByWithRelationInput,
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    }),
  ]);
  ok(res, items.map(shape), 200, { page: q.page, limit: q.limit, total, totalPages: Math.max(1, Math.ceil(total / q.limit)) });
});

productsRouter.get('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  const product = await prisma.product.findUnique({ where: { id }, include });
  if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
  ok(res, shape(product));
});

productsRouter.post('/', async (req, res) => {
  const data = productBody.parse(req.body);
  await assertCategory(data.categoryId);
  const created = await prisma.product.create({ data, include });
  ok(res, shape(created), 201);
});

productsRouter.put('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  const data = productBody.parse(req.body);
  await assertCategory(data.categoryId);
  const updated = await prisma.product.update({ where: { id }, data, include });
  ok(res, shape(updated));
});

productsRouter.patch('/:id/stock', async (req, res) => {
  const { id } = idParam.parse(req.params);
  const body = stockBody.parse(req.body);
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');
  const next = body.quantity ?? product.stock + (body.delta as number);
  if (next < 0) throw new AppError(422, 'INSUFFICIENT_STOCK', `Stock cannot go below 0 (current: ${product.stock})`);
  const updated = await prisma.product.update({ where: { id }, data: { stock: next }, include });
  ok(res, shape(updated));
});

productsRouter.delete('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  await prisma.product.delete({ where: { id } });
  res.status(204).send();
});
