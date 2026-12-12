import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import multer from 'multer';
import { AppError } from '../utils/AppError';

const body = (code: string, message: string, details?: unknown) => ({
  success: false,
  error: { code, message, ...(details ? { details } : {}) },
});

export const notFound = (req: Request, res: Response) =>
  res.status(404).json(body('NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.') || 'body', message: i.message }));
    return res.status(400).json(body('VALIDATION_ERROR', 'Request validation failed', details));
  }
  if (err instanceof AppError) return res.status(err.status).json(body(err.code, err.message, err.details));
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 3 MB or smaller' : err.message;
    return res.status(400).json(body('UPLOAD_ERROR', message));
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') return res.status(409).json(body('DUPLICATE', 'A record with this value already exists'));
    if (err.code === 'P2025') return res.status(404).json(body('NOT_FOUND', 'Record not found'));
    if (err.code === 'P2003') return res.status(409).json(body('CONFLICT', 'Operation violates a relationship constraint'));
  }
  if ((err as { type?: string })?.type === 'entity.parse.failed')
    return res.status(400).json(body('INVALID_JSON', 'Request body is not valid JSON'));
  console.error(err);
  return res.status(500).json(body('INTERNAL_ERROR', 'Something went wrong on the server'));
};
