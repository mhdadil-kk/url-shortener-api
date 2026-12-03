import { connectDB, disconnectDB } from '../lib/db.js';
import { ensureNormalizedUrlsAndIndex } from '../lib/url-migration.js';

const run = async () => {
  await connectDB();
  const summary = await ensureNormalizedUrlsAndIndex();
  console.log('URL migration complete:', summary);
  await disconnectDB();
};

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
