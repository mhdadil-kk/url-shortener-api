/// <reference path="../types/express.d.ts" />
import { Request, Response, NextFunction, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { ERROR_CODES, ERROR_MESSAGES } from '../constants/messages.js';
import { IUserRepository } from '../interfaces/repositories/IUserRepository.js';
import { UnauthorizedError } from '../utils/app-error.js';
import { verifyToken, TokenPayload } from '../utils/token.js';

export const createAuthMiddleware = (userRepository: IUserRepository): RequestHandler => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      let token: string | undefined;

      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      } else if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
      }

      if (!token) {
        throw new UnauthorizedError(
          ERROR_MESSAGES.AUTHENTICATION_REQUIRED,
          ERROR_CODES.AUTHENTICATION_REQUIRED
        );
      }

      let decoded: TokenPayload;
      try {
        decoded = verifyToken(token);
      } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
          throw new UnauthorizedError(
            ERROR_MESSAGES.SESSION_EXPIRED,
            ERROR_CODES.TOKEN_EXPIRED
          );
        }
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_TOKEN, ERROR_CODES.INVALID_TOKEN);
      }

      const currentUser = await userRepository.findById(decoded.userId);
      if (!currentUser) {
        throw new UnauthorizedError(
          ERROR_MESSAGES.USER_NO_LONGER_EXISTS,
          ERROR_CODES.AUTHENTICATION_REQUIRED
        );
      }

      req.user = currentUser;
      next();
    } catch (error) {
      next(error);
    }
  };
};
