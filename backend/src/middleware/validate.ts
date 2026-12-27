import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { HttpError } from './errorHandler.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new HttpError(400, 'Validation failed', {
          fieldErrors: result.error.flatten().fieldErrors,
        })
      );
      return;
    }
    req.body = result.data;
    next();
  };
}
