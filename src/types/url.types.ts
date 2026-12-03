export interface UrlEntity {
  id: string;
  originalUrl: string;
  normalizedOriginalUrl?: string;
  shortCode: string;
  clicks: number;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}
