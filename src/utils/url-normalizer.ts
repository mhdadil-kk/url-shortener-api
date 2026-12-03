import { ERROR_MESSAGES } from '../constants/messages.js';
import { BadRequestError } from './app-error.js';

/**
 * Produces a canonical URL string for duplicate comparison while preserving
 * meaningful path case, query parameters, and fragments.
 */
export const normalizeUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestError(ERROR_MESSAGES.INVALID_URL);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BadRequestError(ERROR_MESSAGES.INVALID_URL);
  }

  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  }

  if (parsed.search) {
    parsed.searchParams.sort();
  } else {
    parsed.search = '';
  }

  if (!parsed.hash) {
    parsed.hash = '';
  }

  return parsed.toString();
};
