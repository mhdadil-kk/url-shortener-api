import { ERROR_CODES, ERROR_MESSAGES } from '../constants/messages.js';
import { CreateUrlRequestDto, UrlResponseDto } from '../dtos/url.dto.js';
import { IUrlRepository } from '../interfaces/repositories/IUrlRepository.js';
import { IUrlService } from '../interfaces/services/IUrlService.js';
import { UrlMapper } from '../mappers/url.mapper.js';
import { HttpStatusCode } from '../types/http.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ShortCodeCollisionError,
} from '../utils/app-error.js';
import { generateShortCode } from '../utils/nanoid.js';
import { normalizeUrl } from '../utils/url-normalizer.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export class UrlService implements IUrlService {
  private static readonly MAX_COLLISION_RETRIES = 5;

  constructor(private readonly urlRepository: IUrlRepository) {}

  public async createUrl(input: CreateUrlRequestDto, userId: string): Promise<UrlResponseDto> {
    const originalUrl = input.originalUrl.trim();
    const normalizedOriginalUrl = normalizeUrl(originalUrl);

    const existingUrl = await this.urlRepository.findByUserAndNormalizedUrl(
      userId,
      normalizedOriginalUrl
    );
    if (existingUrl) {
      throw new ConflictError(
        ERROR_MESSAGES.URL_ALREADY_EXISTS,
        ERROR_CODES.URL_ALREADY_EXISTS
      );
    }

    let attempts = 0;

    while (attempts < UrlService.MAX_COLLISION_RETRIES) {
      const shortCode = generateShortCode(7);

      try {
        const createdUrl = await this.urlRepository.create({
          originalUrl,
          normalizedOriginalUrl,
          shortCode,
          userId,
        });

        return UrlMapper.toResponseDto(createdUrl);
      } catch (error: unknown) {
        if (error instanceof ShortCodeCollisionError) {
          attempts++;
          continue;
        }
        throw error;
      }
    }

    throw new AppError(
      ERROR_MESSAGES.SHORT_CODE_GENERATION_FAILED,
      HttpStatusCode.INTERNAL_SERVER_ERROR
    );
  }

  public async getUserUrls(userId: string): Promise<UrlResponseDto[]> {
    const urls = await this.urlRepository.findByUserId(userId);
    return UrlMapper.toResponseDtoList(urls);
  }

  public async getUrlById(urlId: string, userId: string): Promise<UrlResponseDto> {
    if (!OBJECT_ID_REGEX.test(urlId)) {
      throw new BadRequestError(ERROR_MESSAGES.INVALID_URL_ID);
    }

    const url = await this.urlRepository.findById(urlId);
    if (!url) {
      throw new NotFoundError(ERROR_MESSAGES.URL_NOT_FOUND);
    }

    if (url.userId !== userId) {
      throw new ForbiddenError(ERROR_MESSAGES.FORBIDDEN_VIEW_URL);
    }

    return UrlMapper.toResponseDto(url);
  }

  public async deleteUrl(urlId: string, userId: string): Promise<void> {
    if (!OBJECT_ID_REGEX.test(urlId)) {
      throw new BadRequestError(ERROR_MESSAGES.INVALID_URL_ID);
    }

    const url = await this.urlRepository.findById(urlId);
    if (!url) {
      throw new NotFoundError(ERROR_MESSAGES.URL_NOT_FOUND);
    }

    if (url.userId !== userId) {
      throw new ForbiddenError(ERROR_MESSAGES.FORBIDDEN_DELETE_URL);
    }

    await this.urlRepository.deleteById(urlId);
  }

  public async getOriginalUrlAndTrackClick(shortCode: string): Promise<string> {
    const url = await this.urlRepository.incrementClicksByShortCode(shortCode);
    if (!url) {
      throw new NotFoundError(ERROR_MESSAGES.SHORT_URL_NOT_FOUND);
    }

    return url.originalUrl;
  }
}
