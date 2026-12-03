import { UrlModel } from '../models/url.model.js';
import { normalizeUrl } from '../utils/url-normalizer.js';

export interface UrlMigrationSummary {
  scanned: number;
  backfilled: number;
  legacyDuplicatesPreserved: number;
  invalidUrlsSkipped: number;
}

/**
 * Safely backfills `normalizedOriginalUrl` for legacy documents without deleting
 * any pre-existing records, then ensures the compound partial unique index exists.
 */
export const ensureNormalizedUrlsAndIndex = async (): Promise<UrlMigrationSummary> => {
  const summary: UrlMigrationSummary = {
    scanned: 0,
    backfilled: 0,
    legacyDuplicatesPreserved: 0,
    invalidUrlsSkipped: 0,
  };

  // Seed seen keys with documents that already have normalizedOriginalUrl set.
  const alreadyNormalized = await UrlModel.find(
    { normalizedOriginalUrl: { $type: 'string' } },
    { userId: 1, normalizedOriginalUrl: 1 }
  )
    .lean()
    .exec();

  const seenUserUrls = new Set<string>();
  for (const doc of alreadyNormalized) {
    if (doc.normalizedOriginalUrl) {
      seenUserUrls.add(`${doc.userId.toString()}::${doc.normalizedOriginalUrl}`);
    }
  }

  // Process oldest records first so the earliest canonical link is normalized first.
  const legacyDocs = await UrlModel.find({
    $or: [{ normalizedOriginalUrl: { $exists: false } }, { normalizedOriginalUrl: null }],
  })
    .sort({ createdAt: 1, _id: 1 })
    .exec();

  summary.scanned = legacyDocs.length;

  for (const doc of legacyDocs) {
    let normalized: string;
    try {
      normalized = normalizeUrl(doc.originalUrl);
    } catch {
      summary.invalidUrlsSkipped++;
      console.warn(
        `⚠️ [URL Migration] Skipped malformed legacy URL record ${doc._id.toString()} without deleting data.`
      );
      continue;
    }

    const compositeKey = `${doc.userId.toString()}::${normalized}`;
    if (seenUserUrls.has(compositeKey)) {
      // Do NOT silently delete existing user data. Leave normalizedOriginalUrl unset
      // so the partial unique index excludes this legacy duplicate safely.
      summary.legacyDuplicatesPreserved++;
      console.warn(
        `⚠️ [URL Migration] Preserved legacy duplicate URL record ${doc._id.toString()} for user ${doc.userId.toString()}.`
      );
      continue;
    }

    await UrlModel.updateOne(
      { _id: doc._id },
      { $set: { normalizedOriginalUrl: normalized } }
    ).exec();

    seenUserUrls.add(compositeKey);
    summary.backfilled++;
  }

  await UrlModel.createIndexes();

  return summary;
};
