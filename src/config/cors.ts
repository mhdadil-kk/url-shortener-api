import { env } from './env.js';

const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const VERCEL_ORIGIN_REGEX = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

export const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) {
    return true;
  }

  return (
    origin === env.CLIENT_ORIGIN ||
    origin === 'https://urshortlink.vercel.app' ||
    VERCEL_ORIGIN_REGEX.test(origin) ||
    LOCALHOST_ORIGIN_REGEX.test(origin)
  );
};
