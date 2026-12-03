import mongoose from 'mongoose';
import { ERROR_CODES, ERROR_MESSAGES } from '../constants/messages.js';
import {
  CreateUrlRecord,
  IUrlRepository,
  UpdateUrlRecord,
} from '../interfaces/repositories/IUrlRepository.js';
import { UrlMapper } from '../mappers/url.mapper.js';
import { IUrlDocument, UrlModel } from '../models/url.model.js';
import { UrlEntity } from '../types/url.types.js';
import { ConflictError, ShortCodeCollisionError } from '../utils/app-error.js';
import { BaseRepository } from './base.repository.js';

interface MongoDuplicateError {
  code?: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
  message?: string;
}

export class UrlRepository
  extends BaseRepository<IUrlDocument, UrlEntity, CreateUrlRecord, UpdateUrlRecord>
  implements IUrlRepository
{
  constructor() {
    super(UrlModel, UrlMapper.toDomain);
  }

  public override async create(data: CreateUrlRecord): Promise<UrlEntity> {
    try {
      const doc = await this.model.create({
        originalUrl: data.originalUrl,
        normalizedOriginalUrl: data.normalizedOriginalUrl,
        shortCode: data.shortCode,
        userId: new mongoose.Types.ObjectId(data.userId),
      });
      return this.toDomain(doc);
    } catch (error: unknown) {
      if (this.isMongoDuplicateKeyError(error)) {
        if (this.isNormalizedUrlConflict(error)) {
          throw new ConflictError(
            ERROR_MESSAGES.URL_ALREADY_EXISTS,
            ERROR_CODES.URL_ALREADY_EXISTS
          );
        }
        if (this.isShortCodeConflict(error)) {
          throw new ShortCodeCollisionError();
        }
      }
      throw error;
    }
  }

  public async findByUserId(userId: string): Promise<UrlEntity[]> {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return [];
    }
    const docs = await this.model
      .find({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
    return docs.map((doc) => this.toDomain(doc));
  }

  public async findByUserAndNormalizedUrl(
    userId: string,
    normalizedOriginalUrl: string
  ): Promise<UrlEntity | null> {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return null;
    }
    const doc = await this.model
      .findOne({
        userId: new mongoose.Types.ObjectId(userId),
        normalizedOriginalUrl,
      })
      .exec();
    return doc ? this.toDomain(doc) : null;
  }

  public async incrementClicksByShortCode(shortCode: string): Promise<UrlEntity | null> {
    const doc = await this.model
      .findOneAndUpdate(
        { shortCode },
        { $inc: { clicks: 1 } },
        { returnDocument: 'after' }
      )
      .exec();
    return doc ? this.toDomain(doc) : null;
  }

  private isMongoDuplicateKeyError(error: unknown): error is MongoDuplicateError {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as MongoDuplicateError).code === 11000
    );
  }

  private isNormalizedUrlConflict(error: MongoDuplicateError): boolean {
    if (error.keyPattern && 'normalizedOriginalUrl' in error.keyPattern) {
      return true;
    }
    if (error.keyValue && 'normalizedOriginalUrl' in error.keyValue) {
      return true;
    }
    const msg = error.message ?? '';
    return msg.includes('unique_user_normalized_url') || msg.includes('normalizedOriginalUrl');
  }

  private isShortCodeConflict(error: MongoDuplicateError): boolean {
    if (error.keyPattern && 'shortCode' in error.keyPattern) {
      return true;
    }
    if (error.keyValue && 'shortCode' in error.keyValue) {
      return true;
    }
    const msg = error.message ?? '';
    return msg.includes('shortCode');
  }
}
