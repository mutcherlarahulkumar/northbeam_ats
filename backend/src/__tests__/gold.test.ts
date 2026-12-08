import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closePool, ownerPool, query } from '../db/db.js';
import { runPipeline } from '../pipeline/pipeline.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

const GOLD_TABLES = [
  'dim_user', 'dim_stage', 'dim_requisition', 'dim_person', 'dim_candidate',
  'fct_application', 'fct_stage_interval', 'fct_offer',
];

async function goldCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  // Table names come from the constant above, never from input.
  for (const table of GOLD_TABLES) {
    const [row] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM gold.${table}`, [], ownerPool);
    counts[table] = row!.n;
  }
  return counts;
}

async function one(sql: string): Promise<number> {
  const [row] = await query<{ v: number }>(sql, [], ownerPool);
  return row!.v;
}

describe('gold', () => {
  beforeAll(async () => {
    await runPipeline(dataDir);
  }, 60_000);

  afterAll(async () => {
    await closePool();
  });

  it('gives every application exactly one open interval', async () => {
    const broken = await one(`
      SELECT count(*)::int AS v
      FROM gold.fct_application a
      WHERE (SELECT count(*) FROM gold.fct_stage_interval i
             WHERE i.application_sk = a.application_sk AND i.valid_to IS NULL) <> 1`);
    expect(broken).toBe(0);
  });

  it('never lets two intervals of one application overlap', async () => {
    const overlaps = await one(`
      SELECT count(*)::int AS v
      FROM gold.fct_stage_interval x
      JOIN gold.fct_stage_interval y
        ON y.application_sk = x.application_sk AND y.stage_interval_sk > x.stage_interval_sk
      WHERE tsrange(x.valid_from, x.valid_to) && tsrange(y.valid_from, y.valid_to)`);
    expect(overlaps).toBe(0);
  });

  it('has 32 applications at Offer at the close of 2026-03-31 on valid requisitions', async () => {
    const atOffer = await one(`
      SELECT count(*)::int AS v FROM gold.fct_stage_interval f
      JOIN gold.dim_stage s USING (stage_sk)
      JOIN gold.dim_requisition r ON r.requisition_sk = f.req_sk
      WHERE s.stage_name = 'Offer' AND r.is_valid
        AND f.valid_from < '2026-04-01'
        AND (f.valid_to IS NULL OR f.valid_to >= '2026-04-01')`);
    expect(atOffer).toBe(32);
  });

  it('has 560 people', async () => {
    expect(await one('SELECT count(*)::int AS v FROM gold.dim_person')).toBe(560);
  });

  it('maps the 23 orphan applications to the Unknown requisition', async () => {
    expect(await one("SELECT count(*)::int AS v FROM gold.dim_requisition WHERE requisition_sk = -1 AND req_id = 'UNKNOWN' AND NOT is_valid")).toBe(1);
    expect(await one('SELECT count(*)::int AS v FROM gold.fct_application WHERE req_sk = -1')).toBe(23);
  });

  it('gives identical counts on a second run', async () => {
    const before = await goldCounts();
    expect(before).toEqual({
      dim_user: 14,
      dim_stage: 7,
      dim_requisition: 27,
      dim_person: 560,
      dim_candidate: 601,
      fct_application: 1450,
      fct_stage_interval: 4774,
      fct_offer: 421,
    });
    await runPipeline(dataDir);
    expect(await goldCounts()).toEqual(before);
  }, 60_000);
});
