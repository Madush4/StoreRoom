import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { loginBody, passwordBody, profileBody } from '../schemas';
import { AppError } from '../utils/AppError';
import { ok } from '../utils/respond';
import { requireAuth } from '../middleware/auth';

export const authRouter = Router();

const publicUser = (u: { id: number; email: string; name: string; avatarUrl: string | null }) => ({
  id: u.id, email: u.email, name: u.name, avatarUrl: u.avatarUrl,
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginBody.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  const token = jwt.sign({ sub: String(user.id) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn } as jwt.SignOptions);
  ok(res, { token, user: publicUser(user) });
});

authRouter.get('/me', requireAuth, async (_req, res) => {
  const user = await prisma.user.findUnique({ where: { id: res.locals.userId } });
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User no longer exists');
  ok(res, publicUser(user));
});

// Edit name, email and avatar. avatarUrl: null (or "") removes the photo.
authRouter.patch('/me', requireAuth, async (req, res) => {
  const data = profileBody.parse(req.body);
  const updated = await prisma.user.update({
    where: { id: res.locals.userId },
    data: { name: data.name, email: data.email, ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}) },
  });
  ok(res, publicUser(updated));
});

authRouter.post('/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = passwordBody.parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: res.locals.userId } });
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User no longer exists');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash)))
    throw new AppError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
  if (currentPassword === newPassword) throw new AppError(400, 'SAME_PASSWORD', 'Choose a password different from the current one');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 10) } });
  ok(res, { changed: true });
});
