import pg from 'pg';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

function createPool(connectionString: string, name: string): pg.Pool {
  const p = new pg.Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });
  p.on('error', (err) => {
    logger.error({ err, pool: name }, 'Unexpected Postgres pool error');
  });
  return p;
}

/**
 * The API's pool. Connects as northbeam_api (API_DATABASE_URL): not a table owner, no BYPASSRLS, so row-level
 * security decides what every query sees. This is the default for every helper below.
 */
export const pool = createPool(env.API_DATABASE_URL, 'api');

/**
 * The owner's pool (DATABASE_URL), for the batch pipeline, seeding and tests only. It bypasses row-level
 * security, so it must never serve a request.
 */
export const ownerPool = createPool(env.DATABASE_URL, 'owner');

export type DbClient = pg.PoolClient;

/** Run a single parameterised query. Never interpolate values into SQL. */
export async function query<T extends pg.QueryResultRow>(
  text: string,
  params: unknown[] = [],
  db: pg.Pool = pool,
): Promise<T[]> {
  const result = await db.query<T>(text, params);
  return result.rows;
}

/** Run `fn` inside a transaction; commits on success, rolls back on error. */
export async function withTransaction<T>(fn: (client: DbClient) => Promise<T>, db: pg.Pool = pool): Promise<T> {
  const client = await db.connect();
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
 * Run `fn` in a transaction on the API pool, scoped to the authenticated user.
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
  await Promise.all([pool.end(), ownerPool.end()]);
}
