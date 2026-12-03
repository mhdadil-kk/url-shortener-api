import { CreateUrlRequestDto, UrlResponseDto } from '../../dtos/url.dto.js';

export interface IUrlService {
  createUrl(input: CreateUrlRequestDto, userId: string): Promise<UrlResponseDto>;
  getUserUrls(userId: string): Promise<UrlResponseDto[]>;
  getUrlById(urlId: string, userId: string): Promise<UrlResponseDto>;
  deleteUrl(urlId: string, userId: string): Promise<void>;
  getOriginalUrlAndTrackClick(shortCode: string): Promise<string>;
}
