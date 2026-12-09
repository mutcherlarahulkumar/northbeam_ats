import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closePool, ownerPool, query } from '../db/db.js';
import { runPipeline } from '../pipeline/pipeline.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

const SILVER_TABLES = ['users', 'requisitions', 'candidates', 'applications', 'stage_events', 'interviews', 'offers', 'dq_issues'];

async function silverCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  // Table names come from the constant above, never from input.
  for (const table of SILVER_TABLES) {
    const [row] = await query<{ n: number }>(`SELECT count(*)::int AS n FROM silver.${table}`, [], ownerPool);
    counts[table] = row!.n;
  }
  return counts;
}

async function one<T>(sql: string): Promise<T> {
  const [row] = await query<{ v: T }>(sql, [], ownerPool);
  return row!.v;
}

describe('silver', () => {
  beforeAll(async () => {
    await runPipeline(dataDir);
  }, 60_000);

  afterAll(async () => {
    await closePool();
  });

  it('identifies 560 people by normalised phone', async () => {
    expect(await one<number>('SELECT count(DISTINCT person_key)::int AS v FROM silver.candidates')).toBe(560);
  });

  it('marks 23 applications as being on a missing requisition, and still loads them', async () => {
    expect(await one<number>('SELECT count(*)::int AS v FROM silver.applications WHERE NOT is_req_valid')).toBe(23);
  });

  it('corrects the 111 Engineering salaries stored x100', async () => {
    expect(Number(await one<string>('SELECT max(annual_salary_inr) AS v FROM silver.offers'))).toBeLessThan(10_000_000);
    expect(await one<number>('SELECT count(*)::int AS v FROM silver.offers WHERE salary_corrected')).toBe(111);
  });

  it('loads every table with the expected row counts', async () => {
    expect(await silverCounts()).toEqual({
      users: 14,
      requisitions: 26,
      candidates: 601,
      applications: 1450,
      stage_events: 4774,
      interviews: 1275,
      offers: 421,
      dq_issues: 432,
    });
  });

  it('records every row a rule changed or flagged in dq_issues', async () => {
    const rows = await query<{ rule: string; n: number }>(
      'SELECT rule, count(*)::int AS n FROM silver.dq_issues GROUP BY rule ORDER BY rule',
      [],
      ownerPool,
    );
    expect(Object.fromEntries(rows.map((r) => [r.rule, r.n]))).toEqual({
      application_missing: 9,
      current_stage_disagrees: 96,
      decided_at_cleared_on_open: 91,
      duplicate_person: 82,
      name_whitespace_fixed: 20,
      req_missing: 23,
      salary_x100_corrected: 111,
    });
  });

  it('leaves every Silver count unchanged on a second pipeline run', async () => {
    const before = await silverCounts();
    await runPipeline(dataDir);
    expect(await silverCounts()).toEqual(before);
  }, 60_000);
});
