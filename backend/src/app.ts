import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { requireAuth } from './middleware/auth';
import { errorHandler, notFound } from './middleware/error';
import { authRouter } from './routes/auth';
import { categoriesRouter } from './routes/categories';
import { productsRouter } from './routes/products';
import { dashboardRouter } from './routes/dashboard';
import { uploadDir, uploadsRouter } from './routes/uploads';

fs.mkdirSync(uploadDir, { recursive: true });

export const app = express();
app.use(cors({ origin: env.corsOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }));

app.get('/api/health', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true, data: { status: 'ok' } });
});
app.use('/api/auth', authRouter);
app.use('/api/products', requireAuth, productsRouter);
app.use('/api/categories', requireAuth, categoriesRouter);
app.use('/api/dashboard', requireAuth, dashboardRouter);
app.use('/api/uploads', requireAuth, uploadsRouter);

app.use(notFound);
app.use(errorHandler);
