import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected Postgres pool error');
});

export type DbClient = pg.PoolClient;

/** Run a single parameterised query on the pool. Never interpolate values into SQL. */
export async function query<T extends pg.QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await pool.query<T>(text, params);
  return result.rows;
}

/** Run `fn` inside a transaction; commits on success, rolls back on error. */
export async function withTransaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Run `fn` in a transaction scoped to the authenticated user.
 * Sets `app.user_id` with SET LOCAL semantics so row-level security policies
 * can read it via current_setting('app.user_id'). The value must come from the
 * verified JWT, never from the request body, query or params.
 */
export async function withUserContext<T>(
  userId: string,
  fn: (client: DbClient) => Promise<T>,
): Promise<T> {
  return withTransaction(async (client) => {
    await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
    return fn(client);
  });
}

export async function closePool(): Promise<void> {
  await pool.end();
}
