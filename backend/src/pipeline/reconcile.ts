import { closePool } from '../db/db.js';
import { reconcile } from './controls.js';

/**
 * Entry point: `npm run reconcile`. Prints each control total next to what the metric layer reports.
 * This is command output for a person to read, not a log line, so it goes to stdout rather than the logger.
 */
try {
  const rows = (await reconcile()).map((r) => [r.control, String(r.expected), r.value, r.display, r.match ? 'yes' : 'NO']);
  const table = [['Control', 'Expected', 'Value', 'Display', 'Match'], ...rows];
  const widths = table[0]!.map((_, col) => Math.max(...table.map((row) => row[col]!.length)));
  const line = (row: string[]) => row.map((cell, col) => cell.padEnd(widths[col]!)).join('  ');

  process.stdout.write(`${line(table[0]!)}\n${widths.map((w) => '-'.repeat(w)).join('  ')}\n`);
  for (const row of rows) process.stdout.write(`${line(row)}\n`);
  if (rows.some((row) => row[4] === 'NO')) process.exitCode = 1;
} finally {
  await closePool();
}
