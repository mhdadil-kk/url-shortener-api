import type { UserEntity } from './user.types.js';

declare global {
  namespace Express {
    interface Request {
      user?: UserEntity;
    }
  }
}

export {};
