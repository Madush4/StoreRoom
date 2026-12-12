import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { ok } from '../utils/respond';

export const uploadDir = path.resolve(env.uploadDir);
const allowed: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${allowed[file.mimetype]}`),
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    allowed[file.mimetype] ? cb(null, true) : cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPG, PNG, WEBP or GIF images are allowed')),
});

export const uploadsRouter = Router();
uploadsRouter.post('/', upload.single('image'), (req, res) => {
  if (!req.file) throw new AppError(400, 'NO_FILE', 'Attach an image in the "image" field');
  ok(res, { url: `${env.publicUrl}/uploads/${req.file.filename}`, filename: req.file.filename }, 201);
});
