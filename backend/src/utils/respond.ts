import { Response } from 'express';

export const ok = <T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>) =>
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
