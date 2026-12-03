import { UrlResponseDto } from '../dtos/url.dto.js';
import { IUrlDocument } from '../models/url.model.js';
import { UrlEntity } from '../types/url.types.js';

export class UrlMapper {
  public static toDomain(doc: IUrlDocument): UrlEntity {
    return {
      id: doc._id.toString(),
      originalUrl: doc.originalUrl,
      normalizedOriginalUrl: doc.normalizedOriginalUrl,
      shortCode: doc.shortCode,
      clicks: doc.clicks,
      userId: doc.userId.toString(),
      createdAt: doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt),
      updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt : new Date(doc.updatedAt),
    };
  }

  public static toResponseDto(url: UrlEntity): UrlResponseDto {
    return {
      _id: url.id,
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      clicks: url.clicks,
      userId: url.userId,
      createdAt: url.createdAt.toISOString(),
      updatedAt: url.updatedAt.toISOString(),
    };
  }

  public static toResponseDtoList(urls: UrlEntity[]): UrlResponseDto[] {
    return urls.map((url) => UrlMapper.toResponseDto(url));
  }
}
