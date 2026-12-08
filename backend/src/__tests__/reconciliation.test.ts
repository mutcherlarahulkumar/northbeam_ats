import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closePool } from '../db/db.js';
import { reconcile, type ControlResult } from '../pipeline/controls.js';
import { runPipeline } from '../pipeline/pipeline.js';

// Needs the local test database (northbeam_test, see vitest.config.ts) with migrations applied.
// Every number here comes from a metric function in metrics.sql; the test never recomputes a metric.
const dataDir = fileURLToPath(new URL('../../../data/raw/', import.meta.url));

describe('reconciliation with CONTROL_TOTALS.txt', () => {
  let results: Record<string, ControlResult>;

  beforeAll(async () => {
    await runPipeline(dataDir);
    results = Object.fromEntries((await reconcile()).map((r) => [r.control, r]));
  }, 60_000);

  afterAll(async () => {
    await closePool();
  });

  it('1. unique people in the candidate pool = 560', () => {
    const r = results['Unique people in the candidate pool']!;
    expect(r).toMatchObject({ shown: 560, match: true });
    expect(Number(r.value)).toBe(560);
  });

  it('2. applications at Offer as at 2026-03-31 = 32', () => {
    const r = results['Applications at Offer stage as at 2026-03-31']!;
    expect(r).toMatchObject({ shown: 32, match: true });
  });

  it('3. median time to hire = 58 days', () => {
    const r = results['Median time to hire, days (hires 2026-01-01..2026-06-30)']!;
    expect(r).toMatchObject({ display: '58 days', shown: 58, match: true });
  });

  it('4. total Engineering offered salary = 200,700,000 INR', () => {
    const r = results['Total annual offered salary, Engineering, INR']!;
    expect(r).toMatchObject({ display: 'INR 200,700,000', shown: 200_700_000, match: true });
  });

  // Control 5 does NOT tie, by decision (docs/DATA_RULES.md, docs/DECISIONS.md M2): the exact rate is 164 / 320 =
  // 0.5125, and display strings round half away from zero, so it shows 51.3%. The control's 51.2 matches half-to-even
  // rounding or float error; the rule is not changed to force the number. This test pins the documented outcome.
  it('5. offer acceptance rate = 0.5125 exactly, displayed 51.3% (control 51.2 does not tie)', () => {
    const r = results['Offer acceptance rate, per cent']!;
    expect(r.value).toBe('0.5125');
    expect(r.display).toBe('51.3%');
    expect(r).toMatchObject({ expected: 51.2, match: false });
  });
});
