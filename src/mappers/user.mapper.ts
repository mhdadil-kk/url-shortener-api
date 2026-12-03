import { UserResponseDto } from '../dtos/auth.dto.js';
import { IUserDocument } from '../models/user.model.js';
import { UserEntity } from '../types/user.types.js';

export class UserMapper {
  public static toDomain(doc: IUserDocument): UserEntity {
    return {
      id: doc._id.toString(),
      email: doc.email,
      passwordHash: doc.passwordHash,
      isVerified: Boolean(doc.isVerified),
      createdAt: doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt),
      updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt : new Date(doc.updatedAt),
    };
  }

  public static toResponseDto(user: UserEntity): UserResponseDto {
    return {
      _id: user.id,
      email: user.email,
      isVerified: user.isVerified,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
