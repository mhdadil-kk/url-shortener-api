import { HttpStatusCode } from '../types/http.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(
    message: string,
    statusCode: number = HttpStatusCode.INTERNAL_SERVER_ERROR,
    code?: string,
    isOperational = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;

    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', code?: string) {
    super(message, HttpStatusCode.BAD_REQUEST, code);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized access', code?: string) {
    super(message, HttpStatusCode.UNAUTHORIZED, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden access', code?: string) {
    super(message, HttpStatusCode.FORBIDDEN, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code?: string) {
    super(message, HttpStatusCode.NOT_FOUND, code);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict', code?: string) {
    super(message, HttpStatusCode.CONFLICT, code);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests', code?: string) {
    super(message, HttpStatusCode.TOO_MANY_REQUESTS, code);
  }
}

export class ShortCodeCollisionError extends Error {
  constructor(message = 'Generated short code already exists') {
    super(message);
    this.name = 'ShortCodeCollisionError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

