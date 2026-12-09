import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closePool, ownerPool, query } from '../db/db.js';
import { loadBronze } from '../pipeline/load-bronze.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

// Data rows per source file, counted when profiling data/raw. Fixed numbers, not taken from the readers,
// so a reader bug cannot pass by agreeing with itself.
const SOURCE_ROWS: Record<string, number> = {
  candidates: 601,
  applications: 1450,
  stage_events: 4774,
  requisitions: 26,
  users: 14,
  interviews: 1284,
  offers: 421,
};
const TABLES = Object.keys(SOURCE_ROWS);

async function tableCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  // Table names come from the constant above, never from input.
  for (const table of TABLES) {
    const [row] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM bronze.${table}`, [], ownerPool);
    counts[table] = row!.n;
  }
  return counts;
}

describe('loadBronze', () => {
  beforeAll(async () => {
    await query(`TRUNCATE ${TABLES.map((t) => `bronze.${t}`).join(', ')}, bronze.load_log`, [], ownerPool);
  });

  afterAll(async () => {
    await closePool();
  });

  it('lands every source row once, and a second run adds nothing', async () => {
    const first = await loadBronze(dataDir);
    const afterFirst = await tableCounts();
    const second = await loadBronze(dataDir);
    const afterSecond = await tableCounts();

    expect(afterFirst).toEqual(SOURCE_ROWS);
    expect(afterSecond).toEqual(afterFirst);
    expect(Object.fromEntries(first.map((r) => [r.table, r.rowsInserted]))).toEqual(SOURCE_ROWS);
    expect(second.every((r) => r.rowsInserted === 0 && r.rowsRead === SOURCE_ROWS[r.table])).toBe(true);

    const log = await query<{ status: string; n: number }>(
      'SELECT status, count(*)::int AS n FROM bronze.load_log GROUP BY status',
      [],
      ownerPool,
    );
    expect(log).toEqual([{ status: 'succeeded', n: TABLES.length * 2 }]);
  }, 60_000);
});
