import { ownerPool, query } from '../db/db.js';

/**
 * The five figures in data/raw/CONTROL_TOTALS.txt, and the metric call that should reproduce each.
 * Only metric functions are called here: nothing is recomputed in TypeScript.
 */
export const CONTROLS = [
  {
    control: 'Unique people in the candidate pool',
    expected: 560,
    sql: 'SELECT value, display FROM metrics.unique_people()',
  },
  {
    control: 'Applications at Offer stage as at 2026-03-31',
    expected: 32,
    sql: "SELECT value, display FROM metrics.applications_at_stage('Offer', '2026-03-31')",
  },
  {
    control: 'Median time to hire, days (hires 2026-01-01..2026-06-30)',
    expected: 58,
    sql: "SELECT value, display FROM metrics.median_time_to_hire_days('2026-01-01', '2026-06-30')",
  },
  {
    control: 'Total annual offered salary, Engineering, INR',
    expected: 200_700_000,
    sql: "SELECT value, display FROM metrics.total_offered_salary_inr('Engineering')",
  },
  {
    control: 'Offer acceptance rate, per cent',
    expected: 51.2,
    sql: 'SELECT value, display FROM metrics.offer_acceptance_rate()',
  },
] as const;

export interface ControlResult {
  control: string;
  expected: number;
  value: string;
  display: string;
  /** The number the display string shows, e.g. 'INR 200,700,000' -> 200700000, '51.3%' -> 51.3. */
  shown: number;
  match: boolean;
}

/** Call each control's metric function, as the owner (full scope), and compare what it displays with the control figure. */
export async function reconcile(): Promise<ControlResult[]> {
  const results: ControlResult[] = [];
  for (const { control, expected, sql } of CONTROLS) {
    const [row] = await query<{ value: string; display: string }>(sql, [], ownerPool);
    const shown = Number(row!.display.replace(/[^0-9.-]/g, ''));
    results.push({ control, expected, value: row!.value, display: row!.display, shown, match: shown === expected });
  }
  return results;
}
