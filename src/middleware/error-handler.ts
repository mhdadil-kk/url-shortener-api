import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { HttpStatusCode } from '../types/http.js';
import { AppError } from '../utils/app-error.js';

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: 'error',
      statusCode: err.statusCode,
      ...(err.code && { code: err.code }),
      message: err.message,
    });
    return;
  }

  const maybeMongo = err as { code?: number };
  if (maybeMongo.code === 11000) {
    res.status(HttpStatusCode.CONFLICT).json({
      status: 'error',
      statusCode: HttpStatusCode.CONFLICT,
      message: 'A record with this value already exists.',
    });
    return;
  }

  console.error('💥 UNEXPECTED ERROR:', err);

  const statusCode = HttpStatusCode.INTERNAL_SERVER_ERROR;
  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    ...(env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};
