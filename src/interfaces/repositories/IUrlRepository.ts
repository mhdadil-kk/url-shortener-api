import { UrlEntity } from '../../types/url.types.js';
import { IRepository } from './IRepository.js';

export interface CreateUrlRecord {
  originalUrl: string;
  normalizedOriginalUrl: string;
  shortCode: string;
  userId: string;
}

export interface UpdateUrlRecord {
  originalUrl?: string;
  normalizedOriginalUrl?: string;
}

export interface IUrlRepository extends IRepository<UrlEntity, CreateUrlRecord, UpdateUrlRecord> {
  findByUserId(userId: string): Promise<UrlEntity[]>;
  findByUserAndNormalizedUrl(userId: string, normalizedOriginalUrl: string): Promise<UrlEntity | null>;
  incrementClicksByShortCode(shortCode: string): Promise<UrlEntity | null>;
}
