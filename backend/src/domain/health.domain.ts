import { query } from '../db/db.js';

/** Returns true if Postgres answers a trivial query. */
export async function pingDatabase(): Promise<boolean> {
  try {
    await query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
