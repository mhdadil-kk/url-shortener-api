import { UserEntity } from '../../types/user.types.js';
import { IRepository } from './IRepository.js';

export interface CreateUserRecord {
  email: string;
  passwordHash: string;
  isVerified?: boolean;
}

export interface UpdateUserRecord {
  passwordHash?: string;
  isVerified?: boolean;
}

export interface IUserRepository extends IRepository<UserEntity, CreateUserRecord, UpdateUserRecord> {
  findByEmail(email: string): Promise<UserEntity | null>;
  updatePasswordHash(id: string, passwordHash: string): Promise<UserEntity | null>;
  markVerified(id: string): Promise<UserEntity | null>;
}
