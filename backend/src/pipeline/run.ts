import { fileURLToPath } from 'node:url';
import { closePool } from '../db/db.js';
import { runPipeline } from './pipeline.js';

/** Entry point: `npm run pipeline`. Lands data/raw in Bronze, then rebuilds Silver and Gold. */
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

try {
  await runPipeline(dataDir);
} catch {
  // The failure has already been logged where it happened; Bronze marks the file failed, SQL layers roll back.
  process.exitCode = 1;
} finally {
  await closePool();
}
