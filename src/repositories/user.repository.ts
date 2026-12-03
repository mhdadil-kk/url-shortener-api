import {
  CreateUserRecord,
  IUserRepository,
  UpdateUserRecord,
} from '../interfaces/repositories/IUserRepository.js';
import { UserMapper } from '../mappers/user.mapper.js';
import { IUserDocument, UserModel } from '../models/user.model.js';
import { UserEntity } from '../types/user.types.js';
import { BaseRepository } from './base.repository.js';

export class UserRepository
  extends BaseRepository<IUserDocument, UserEntity, CreateUserRecord, UpdateUserRecord>
  implements IUserRepository
{
  constructor() {
    super(UserModel, UserMapper.toDomain);
  }

  public async findByEmail(email: string): Promise<UserEntity | null> {
    const doc = await this.model.findOne({ email: email.trim().toLowerCase() }).exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async updatePasswordHash(id: string, passwordHash: string): Promise<UserEntity | null> {
    return this.updateById(id, { passwordHash });
  }

  public async markVerified(id: string): Promise<UserEntity | null> {
    return this.updateById(id, { isVerified: true });
  }
}
