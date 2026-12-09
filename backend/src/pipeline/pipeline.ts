import { loadBronze } from './load-bronze.js';
import { runTransforms } from './transform.js';

/** The whole batch: land data/raw in Bronze, then rebuild the SQL layers. Used by run.ts and the tests. */
export async function runPipeline(dataDir: string): Promise<void> {
  await loadBronze(dataDir);
  await runTransforms();
}
