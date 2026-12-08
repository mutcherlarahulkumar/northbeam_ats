import { fileURLToPath } from 'node:url';
import { closePool } from '../db/db.js';
import { loadBronze } from './load-bronze.js';

/** Entry point: `npm run pipeline`. Lands data/raw in Bronze. */
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

try {
  await loadBronze(dataDir);
} catch {
  // The failing file has already been logged and marked failed in bronze.load_log.
  process.exitCode = 1;
} finally {
  await closePool();
}
