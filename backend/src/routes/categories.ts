import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { categoryBody, categoryQuery, idParam } from '../schemas';
import { AppError } from '../utils/AppError';
import { ok } from '../utils/respond';

export const categoriesRouter = Router();
const withCount = { _count: { select: { products: true } } } as const;
const shape = <T extends { _count: { products: number } }>({ _count, ...c }: T) => ({ ...c, productCount: _count.products });

categoriesRouter.get('/', async (req, res) => {
  const { search } = categoryQuery.parse(req.query);
  const items = await prisma.category.findMany({
    where: search ? { name: { contains: search, mode: 'insensitive' } } : undefined,
    include: withCount,
    orderBy: { name: 'asc' },
  });
  ok(res, items.map(shape), 200, { total: items.length });
});

categoriesRouter.post('/', async (req, res) => {
  const data = categoryBody.parse(req.body);
  const created = await prisma.category.create({ data, include: withCount });
  ok(res, shape(created), 201);
});

categoriesRouter.put('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  const data = categoryBody.parse(req.body);
  const updated = await prisma.category.update({ where: { id }, data, include: withCount });
  ok(res, shape(updated));
});

categoriesRouter.delete('/:id', async (req, res) => {
  const { id } = idParam.parse(req.params);
  const found = await prisma.category.findUnique({ where: { id }, include: withCount });
  if (!found) throw new AppError(404, 'NOT_FOUND', 'Category not found');
  if (found._count.products > 0)
    throw new AppError(409, 'CATEGORY_IN_USE', `Cannot delete: ${found._count.products} product(s) use this category`);
  await prisma.category.delete({ where: { id } });
  res.status(204).send();
});
